# PostgreSQL Setup Instructions

## 1. Prerequisites
Ensure PostgreSQL is installed on your machine. You can download it from [https://www.postgresql.org/download/](https://www.postgresql.org/download/).

## 2. Create the Database
Open `psql` (PostgreSQL command line) or pgAdmin and run the following commands:
```sql
CREATE DATABASE neuroxai;
CREATE USER postgres WITH PASSWORD 'postgres';
GRANT ALL PRIVILEGES ON DATABASE neuroxai TO postgres;
```
*Note: If you use a different user or password, update the `DATABASE_URL` in `.env` accordingly.*

## 3. Verify `.env` configuration
In the `backend/.env` file, ensure you have:
```env
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/neuroxai
```

## 4. Run Migrations
After setting up the database, run the Alembic migrations from the `backend` directory to create the tables:
```bash
../venv/Scripts/python.exe -m alembic upgrade head
```
