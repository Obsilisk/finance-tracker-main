# Finance Tracker Application

A personal finance tracker with a React/Vite UI connected to a Java API and MySQL database.

- React + Vite frontend
- Java HTTP API backend
- MySQL database
- Original Java Swing screens are still included for desktop use

## Full Stack Local Setup

Run MySQL first, then the Java API, then the React UI.

### 1. Set Up MySQL

Create the database and tables:

```batch
run_database_setup.bat
```

Or run the schema manually:

```sql
SOURCE src/main/resources/schema.sql;
```

### 2. Configure Database Credentials

The Java API reads these environment variables:

```powershell
$env:DB_URL="jdbc:mysql://localhost:3306/expense_tracker?useSSL=false&allowPublicKeyRetrieval=true"
$env:DB_USER="root"
$env:DB_PASSWORD="root"
$env:PORT="8080"
```

If you do not set them, the defaults are:

- `DB_URL`: `jdbc:mysql://localhost:3306/expense_tracker?useSSL=false&allowPublicKeyRetrieval=true`
- `DB_USER`: `root`
- `DB_PASSWORD`: `root`
- `PORT`: `8080`

### 3. Build and Run the Java API

Recommended on Windows:

```batch
build_project.bat
run_application.bat
```

Or with Maven:

```bash
mvn clean package
java -jar target/finance-tracker-1.0-SNAPSHOT-jar-with-dependencies.jar
```

The API will run at:

```text
http://localhost:8080/api
```

Health check:

```text
http://localhost:8080/api/health
```

### 4. Run the React UI

In a second terminal:

```bash
npm install
npm run dev
```

On Windows you can also run:

```batch
run_web_ui.bat
```

Open:

```text
http://localhost:5173
```

Vite proxies `/api` to `http://localhost:8080`, so the browser UI talks to the Java API, and the Java API talks to MySQL.

## Deploy to Vercel

Vercel can host the React/Vite frontend. The Java API and MySQL database must be hosted separately because Vercel does not run this Java HTTP server as a normal Java backend.

Production architecture:

- Vercel: React/Vite frontend
- Java-capable host: Java API JAR
- Hosted MySQL: production database

### Vercel Frontend Settings

Set this environment variable in Vercel:

```text
VITE_API_URL=https://your-java-api-host.example.com
```

Then deploy:

```bash
npm run build
vercel --prod
```

### Java API Host Settings

Set these variables wherever you host the Java API:

```text
DB_URL=jdbc:mysql://your-mysql-host:3306/expense_tracker?useSSL=true
DB_USER=your_mysql_user
DB_PASSWORD=your_mysql_password
PORT=8080
CORS_ORIGIN=https://your-vercel-app.vercel.app
```

## Web App Features

- Login and sign-up through Java + MySQL
- Income and expense transaction entry saved in MySQL
- Dashboard cards for balance, income, and expenses
- Six-month cash-flow chart
- Top spending categories
- Searchable and filterable transaction history
- CSV export
- Responsive UI for desktop and mobile

## Original Desktop App

The original Swing UI is still in `src/main/java/com/financetracker/view`.

Because the packaged JAR now starts the Java API, run the Swing login screen from your IDE or with a classpath command if you still need the desktop version.

## Prerequisites

- Java JDK 11 or higher
- Maven optional; `build_project.bat` can fall back to `javac`
- Node.js and npm
- MySQL Server 5.7 or higher

## Features

- **User Authentication**: Login and Sign Up functionality
- **Transaction Management**: Add income and expense transactions
- **Transaction History**: View all transactions with filtering and summary
- **Account Summary**: Track total income, expenses, and balance

## Default Database Credentials

- **Username**: root
- **Password**: root
- **Database**: expense_tracker
- **Host**: localhost:3306

**Note**: Change these credentials for production use!

## Project Structure

```
finance-tracker-main/
├── index.html                  (Vite entry)
├── package.json                (React/Vite scripts)
├── vercel.json                 (Vercel frontend config)
├── pom.xml                     (Maven configuration)
├── src/
│   ├── web/                    (React UI)
│   └── main/
│       ├── java/
│       │   └── com/financetracker/
│       │       ├── api/         (Java HTTP API)
│       │       ├── controller/  (Business logic)
│       │       ├── models/      (Data models)
│       │       ├── util/        (Utilities)
│       │       └── view/        (UI components)
│       └── resources/
│           └── schema.sql       (Database schema)
├── target/                      (Compiled artifacts)
└── lib/                         (External libraries)
```

## Troubleshooting

### "Database connection failed" error

- Ensure MySQL Server is running
- Verify `DB_URL`, `DB_USER`, and `DB_PASSWORD`
- Check that the database and tables exist (run schema.sql)

### "JDBC Driver not found" error

- Maven dependency might not be resolved
- Run: `mvn clean package` to download dependencies

### Application won't start

- Ensure Java 11+ is installed: `java -version`
- Ensure the JAR file exists in `target/` directory
- Check for port conflicts on localhost

### React login fails

- Ensure the Java API is running on `http://localhost:8080`
- Ensure MySQL is running and the schema exists
- Open `http://localhost:8080/api/health` and confirm `databaseConnected` is `true`

## Technologies Used

- **Java 11**: Programming language
- **Java HTTP Server**: Backend API
- **Swing**: Original desktop GUI framework
- **React**: Web UI
- **Vite**: Frontend build tool
- **MySQL**: Database
- **Maven or javac**: Java build
- **Gson**: JSON serialization
- **MySQL JDBC Driver**: Database connectivity

## License

This project is for educational purposes.
