# MBW Customer Loyalty Points

A loyalty points system for a vehicle workshop. Customers earn points on services and spend them on rewards.
Built with a React frontend and a Laravel API on MySQL.

## Features
- Customers with membership tiers, CSV import, duplicate phone and ID checks
- Points configuration set by an admin: services, vehicles, service packages, tiers, point rules
- Award and redeem points (calculated and checked on the server), full transaction ledger with search and paging
- Points expiry (oldest points expire first) and an "expiring soon" list
- Login with hashed passwords, roles (Admin, Service Advisor, Auditor and custom roles)
- Light and dark themes

## Tech
React + Vite, Laravel (PHP 8.2+), MySQL.

## Setup
Needs PHP 8.2+, Composer, Node.js and MySQL (XAMPP works).

1. Create an empty MySQL database, for example `mbw_loyalty_v2`.
2. Backend:
   ```
   cd mbw-api
   composer install
   copy .env.example .env
   php artisan key:generate
   ```
   In `.env` set `DB_CONNECTION=mysql`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`.
   Optional: set `SEED_USER_PASSWORD=` to choose the demo login password. Otherwise a random one is printed.
   ```
   php artisan migrate --seed
   php artisan serve
   ```
3. Frontend (second terminal):
   ```
   cd frontend
   npm install
   npm run dev
   ```
4. Open http://localhost:5173 and log in as `@admin` (or `admin`) with the seeded password.

## Useful commands (in `mbw-api`)
| Command | What it does |
|---|---|
| `php artisan customers:import file.csv` | import customers (columns: name, phone, points) |
| `php artisan points:expire` | expire old points (run daily) |
| `php artisan demo:clear` | delete all customers and transactions |

## Limits
- Meant for a trusted office network. There is no HTTPS and no automated test suite.
- Change the demo password before real use. Do not commit `.env` or real customer data.
