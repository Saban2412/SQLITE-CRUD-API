# SQLite Todo CRUD API 🚀

An upgraded, production-ready RESTful API for managing daily tasks (Todo list). This project is built using **Node.js** and **Express.js**, migrating from a temporary in-memory array to a persistent **SQLite database architectural layer**. All API endpoints maintain exact contract parity with previous iterations while guaranteeing full data persistence across application lifecycles.

---

## 🛠️ Architectural Paradigm Shift

In the initial iteration, our system layer was modeled as:
`Client ➔ API ➔ JavaScript Array (In-Memory)`

This version implements a robust storage persistence layer:
`Client ➔ API ➔ SQLite Database (Disk Storage)`

Because persistence is treated strictly as an implementation detail hidden behind the API boundary, clients continue to execute the identical HTTP contract shapes seamless and uninterrupted.

### 💾 Why SQLite Was Chosen
1. **Zero-Configuration Setup:** SQLite requires no external engine installation, independent daemon processing, or server provisioning. The database lives natively within a lightweight file inside the project directory.
2. **Atomic Integrity:** It provides full ACID compliance, offering native transactions which were leveraged during data seeding phases.
3. **Sub-millisecond Local Execution:** Perfect for small-to-medium scale service layers and development environments where network latency to a remote database database cluster is undesirable.

---

## 🚀 Getting Started & Local Setup

### 1. Clone the Repository
```bash
git clone [https://github.com/your-username/SQLITE-CRUD-API.git](https://github.com/your-username/SQLITE-CRUD-API.git)
cd SQLITE-CRUD-API
```

### 2. Install Dependencies

Install all core routing tools and the performance-optimized better-sqlite3 native database driver:
```bash
npm install
``` 

### 3. Launch the API Server
```bash
npm start
```

_Note: On the very first execution, the system will automatically provision a new tasks.db file in the root root folder, construct the tasks schema table, and insert 3 initial seeding sample tasks if the table is empty._

---

## 📊 Database Inspection & Manual Queries
The underlying storage layer can be explored natively using utility viewers like DB Browser for SQLite.

![Database Photo](./images/tasks-db-sc.png)

Here is a visual inspection of the running database schema and manual query executions:

Manual SQL Query Benchmarks Executed:
To verify live system state alignment, the following queries were successfully executed against the database engine:

```sql
SELECT * FROM tasks;
```
![Query Photo](./images/select-all-tasks.png)


```sql
SELECT * FROM tasks WHERE done = 1;
```

![Query Photo](./images/select-done-tasks.png)

---

## 📖 Interactive API Sandbox (Swagger UI)
The endpoint contract and schemas remain fully documented and available for direct interaction via Swagger. Boot the local runtime instance and open your browser at:

👉 http://localhost:3000/api-docs

(./images/swagger.png)