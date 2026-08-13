const express = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require('./swagger.json'); 

const Database = require('better-sqlite3');//includes better-sqlite3

const app = express();
app.use(express.json());
const PORT =3000;
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocument));

//------------------------------
//      HEALTH CHECK
//------------------------------

app.get("/",(req,res)=>{
    res.send({ "name": "Task API", "version": "1.0", "endpoints": ["/tasks"] })
})
app.get("/health",(req,res)=>{
    res.send({status: "ok"})
})

//-----------------------------------
//    CREATING TABLE AND SEEDING
//-----------------------------------


try{
const db = new Database('tasks.db', { verbose: console.log });  //creates tasks.db file on first run, 
                                                                //verbose allows us to see every sql command in console

db.exec(`
    CREATE TABLE IF NOT EXISTS tasks(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        done BOOLEAN NOT NULL DEFAULT 0
        )
    `);

const rows = db.prepare("SELECT COUNT(*) AS count FROM tasks").get();

if(rows.count === 0){
    console.log("Database is empty. Seeding data...")

const insert = db.prepare("INSERT INTO tasks (title , done) VALUES (? , ?)");

insert.run("Sleep for 8 hours", 1);
insert.run("Walk the cat", 0);
insert.run("Finish this assignment", 0);
};
global.db=db;
}catch(error){
    console.error(`CRITICAL ERROR: ${error.message}`);
    process.exit(1); //if database init crashes, server stops automatically
}

//------------------------------
//  PLAYING STAGE: gatekeeper
//------------------------------
try{
    db.exec(`
        CREATE TABLE IF NOT EXISTS api_logs(
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ip_address TEXT,
        endpoint TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
        )
        `)
}catch(error){
    console.error(`CRITICAL ERROR: ${error.message}`);
    process.exit(1); 
}

app.use((req, res, next) => {
    const reqIp = req.ip;
    const reqRoute = req.originalUrl;

    try {
        global.db.prepare(`INSERT INTO api_logs (ip_address, endpoint) VALUES (?, ?)`).run(reqIp, reqRoute);
        
        const result = global.db.prepare(`
            SELECT COUNT(*) as Total
            FROM api_logs
            WHERE ip_address = ? AND timestamp >= datetime('now', '-10 seconds')
        `).get(reqIp);

        if (result && result.Total > 5) {
            return res.status(429).json({ error: "Hold on bot! Know your limits!" });
        }

        next();
    } catch (error) {
        console.error(`Middleware database error: ${error.message}`);
        return next(error);
    }
});

//------------------------------
//      READ FROM DATABASE
//------------------------------

app.get("/tasks",(req,res)=>{
    try{
        const tasks = global.db.prepare("SELECT * FROM tasks").all();
        res.status(200).json(tasks)
    }catch(error){
        console.error(`Error fetching tasks ${error.message}`);
        res.status(500).json({error: "Internal Server Error"});
    }
});

app.get("/tasks/:id",(req,res)=>{
   const reqId = Number(req.params.id);
    try{
        const task = global.db.prepare("SELECT * FROM tasks WHERE id = ?").get(reqId);

        if(!task){
            res.status(404).json({error: `Task with id:${reqId} is not found!`})
    }
        res.status(200).json(task);
    }catch(error){
        console.error(`Error fetching task with id: ${reqId}`);
        res.status(500).json({error: "Internal server error"});
    }

})

//------------------------------
//      CREATE NEW TASK
//------------------------------
app.post("/tasks",(req,res)=>{
    const reqTitle = req.body.title;
    const reqDone = req.body.done !== undefined ? req.body.done : false;
    try{
        if(!reqTitle || reqTitle.trim() ===''){
            return res.status(400).json({error: "Title is required!"});
        }
        const result = global.db.prepare(`INSERT INTO tasks (title , done) VALUES (? , ?)`).run(reqTitle,reqDone ? 1 : 0);

        res.status(201).json({
            id:result.lastInsertRowid,
            title:reqTitle,
            done:reqDone
        });

    }catch(error){
        console.error(`ERROR: ${error.message}`);
        res.status(500).json({error: "Internal server error!"});
    }
});

//------------------------------
//      CREATE NEW TASK
//------------------------------
app.post("/tasks", (req, res) => {
    const reqTitle = req.body.title;
    // Ako done nije poslat, podrazumevamo da je false (0)
    const reqDone = req.body.done !== undefined ? req.body.done : false; 

    try {
        if (!reqTitle || reqTitle.trim() === '') {
            return res.status(400).json({ error: "Title is required!" });
        }

        const result = global.db.prepare(`INSERT INTO tasks (title , done) VALUES (? , ?)`).run(reqTitle, reqDone ? 1 : 0);

        res.status(201).json({
            id: result.lastInsertRowid,
            title: reqTitle,
            done: reqDone
        });

    } catch (error) {
        console.error(`ERROR: ${error.message}`);
        res.status(500).json({ error: "Internal server error!" });
    }
});

//------------------------------
//      UPDATE & DELETE
//------------------------------
app.put("/tasks/:id", (req, res) => {
    const id = Number(req.params.id);
    const { title, done } = req.body;

    try {
        const taskExists = global.db.prepare("SELECT * FROM tasks WHERE id = ?").get(id);
        if (!taskExists) {
            return res.status(404).json({ error: "Task with this id does not exist!" });
        }

        const finalTitle = title !== undefined ? title : taskExists.title;
        const finalDone = done !== undefined ? done : taskExists.done;

        if (typeof finalTitle === 'string' && finalTitle.trim() === '') {
            return res.status(400).json({ error: "Title cannot be empty!" });
        }

        global.db.prepare(`UPDATE tasks SET title = ?, done = ? WHERE id = ?`)
                 .run(finalTitle, finalDone ? 1 : 0, id);

        res.status(200).json({
            id: id,
            title: finalTitle,
            done: !!finalDone 
        });

    } catch (error) {
        console.error(`ERROR: ${error.message}`);
        res.status(500).json({ error: "Internal server error!" });
    }
});

app.delete("/tasks/:id", (req, res) => {
    const id = Number(req.params.id);
    
    try {
        const result = global.db.prepare(`DELETE FROM tasks WHERE id = ?`).run(id);

        if (result.changes === 0) {
            return res.status(404).json({ error: "Task with this id does not exist!" });
        }
        
        return res.status(204).send();

    } catch (error) {
        console.error(`ERROR: ${error.message}`);
        res.status(500).json({ error: "Internal server error!" });
    }
});

//------------------------------
//      CONNECTION
//------------------------------
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});