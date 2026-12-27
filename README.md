# Warranty Asset System

A full-stack academic asset-management project for tracking purchases, warranty expiry and maintenance records.

## Features

- Registration, login and an asset dashboard.
- Product records, warranty expiry calculation and maintenance tracking.
- User-scoped asset operations and optional invoice handling.

## Tech Stack

React · Node.js · Express · MongoDB · Mongoose · bcrypt · JWT

## Project Structure

| Path | Purpose |
| --- | --- |
| `App.js`, `Login.js`, `Register.js`, `Dashboard.js` | React interface |
| `server.js`, `routes/`, `controllers/` | API |
| `models/`, `middleware/` | Data models and authentication |

## Development Status

The current main branch contains the original frontend and backend source. Reproducible setup, private invoice handling and validation improvements are available in [draft PR #1](https://github.com/p-saiprasanth/Warranty-Asset-System/pull/1). The draft passed frontend build and local HTTP tests with test doubles; real MongoDB persistence still needs verification. Follow the draft's setup guide for local testing with synthetic records.

This repository is a fork of the upstream Warranty-Asset-System project; its commit history preserves original contributors and attribution.
