"use strict";
/*
 * HTTP integration smoke tests: real Express routes, middleware, bcrypt, JWT,
 * multipart handling and file I/O with synthetic in-memory model doubles.
 * This never connects to MongoDB or uses a tracked .env or uploaded document.
 * From repository root: npm run test:api
 */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");

const localHome = fs.mkdtempSync(path.join(os.tmpdir(), "warranty-http-test-"));
process.env.HOME = localHome;
process.env.USERPROFILE = localHome;
process.env.WARRANTY_JWT_SECRET = crypto.randomBytes(32).toString("hex");
const root = path.resolve(__dirname, "../backend/src");

function modelDouble() {
  let seq = 0;
  const data = new Map();
  const matches = (item, query) => Object.entries(query).every(([key,val]) =>
    String(item[key]) === String(val));
  class Model {
    constructor(values) { Object.assign(this, values, { _id: (++seq).toString(16).padStart(24,"0") }); }
    async save() { data.set(this._id,this); return this; }
    static async findOne(query) { return [...data.values()].find(row=>matches(row,query)) || null; }
    static find(query) { return { sort: async () => [...data.values()].filter(row => matches(row,query)) }; }
    static async deleteOne(query) { const found = await this.findOne(query); if (found) data.delete(found._id); }
    static async deleteMany(query) { for (const row of [...data.values()]) if(matches(row,query)) data.delete(row._id); }
  }
  return { Model, data };
}

const users = modelDouble(), products = modelDouble(), maintenance = modelDouble();
for (const [name, model] of Object.entries({ User: users.Model, Product: products.Model, Maintenance: maintenance.Model })) {
  const filename = require.resolve(path.join(root,"models",name+".js"));
  require.cache[filename] = { id:filename, filename, loaded:true, exports:model };
}

const { app } = require(path.join(root,"server.js"));

async function launch() {
  return new Promise((resolve,reject) => {
    const server = app.listen(0,"127.0.0.1",() => resolve(server));
    server.once("error",reject);
  });
}

test("local HTTP demo: authentication, owner isolation, synthetic invoice and maintenance lifecycle", async (t) => {
  const server = await launch();
  t.after(async () => {
    await new Promise((resolve,reject)=>server.close(err => err ? reject(err):resolve()));
    fs.rmSync(localHome,{recursive:true,force:true});
  });
  const base = "http://127.0.0.1:"+server.address().port;
  async function request(route, options={}) {
    const headers = {...options.headers};
    let body = options.body;
    if(body && !(body instanceof FormData)) {
      headers["content-type"]="application/json";
      body=JSON.stringify(body);
    }
    if(options.token) headers["x-auth-token"]=options.token;
    return fetch(base+route,{method:options.method||"GET",headers,body});
  }

  const health = await request("/");
  assert.equal(health.status,200);
  assert.equal((await health.json()).status,"ok");
  assert.equal((await request("/api/products")).status,401);
  
  const one={name:"Fictional Alice",email:"alice@example.test",password:"synthetic-pass-one"};
  const two={name:"Fictional Bob",email:"bob@example.test",password:"synthetic-pass-two"};
  for(const person of [one,two]) {
    assert.equal((await request("/api/auth/register",{method:"POST",body:person})).status,201);
  }
  assert.equal((await request("/api/auth/register",{method:"POST",body:one})).status,400);
  assert.equal((await request("/api/auth/login",{method:"POST",body:{...one,password:"invalid"}})).status,401);
  const stored=await users.Model.findOne({email:one.email});
  assert.notEqual(stored.password,one.password);
  const loginOne=await request("/api/auth/login",{method:"POST",body:one});
  const loginTwo=await request("/api/auth/login",{method:"POST",body:two});
  assert.equal(loginOne.status,200);
  assert.equal(loginTwo.status,200);
  const tokenOne=(await loginOne.json()).token,tokenTwo=(await loginTwo.json()).token;
  assert.ok(tokenOne && tokenTwo && tokenOne!==tokenTwo);

  const asset=new FormData();
  asset.set("productName","Fictional lamp");
  asset.set("purchaseDate","2024-01-31");
  asset.set("warrantyPeriod","1");
  const dummy="%PDF-1.7\nFictional document header test only.";
  asset.set("invoice",new Blob([dummy],{type:"application/pdf"}),"dummy.pdf");
  const created=await request("/api/products/add",{method:"POST",token:tokenOne,body:asset});
  assert.equal(created.status,201);
  const product=await created.json();
  assert.equal(product.expiryDate,"2024-02-29T00:00:00.000Z");
  assert.equal((await (await request("/api/products",{token:tokenOne})).json()).length,1);
  assert.equal((await (await request("/api/products",{token:tokenTwo})).json()).length,0);

  assert.equal((await request("/api/products/"+product._id+"/invoice",{token:tokenTwo})).status,404);
  const ownedInvoice=await request("/api/products/"+product._id+"/invoice",{token:tokenOne});
  assert.equal(ownedInvoice.status,200);
  assert.equal(await ownedInvoice.text(),dummy);

  const record={productId:product._id,description:"Fictional scheduled service"};
  assert.equal((await request("/api/products/maintenance",{method:"POST",token:tokenTwo,body:record})).status,404);
  assert.equal((await request("/api/products/maintenance",{method:"POST",token:tokenOne,body:record})).status,201);
  assert.equal(maintenance.data.size,1);
  assert.equal((await request("/api/products/"+product._id,{method:"DELETE",token:tokenTwo})).status,404);
  assert.equal((await request("/api/products/"+product._id,{method:"DELETE",token:tokenOne})).status,200);
  assert.equal(products.data.size,0);
  assert.equal(maintenance.data.size,0);
  assert.equal((await request("/api/products/"+product._id+"/invoice",{token:tokenOne})).status,404);
});
