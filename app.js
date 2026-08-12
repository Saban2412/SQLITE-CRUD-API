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
    const reqDone = req.body.done;
    try{
        if(!reqTitle || reqTitle.trim() ===''){
            res.status(400).json({error: "Title is required!"});
        }
        global.db.prepare(`INSERT INTO tasks (title , done) VALUES (? , ?)`).run(reqTitle,reqDone ? 1 : 0);

        res.status(201).json(req.body);

    }catch(error){
        console.error(`ERROR: ${error.message}`);
        res.status(500).json({error: "Internal server error!"});
    }
})

//------------------------------
//      CONNECTION
//------------------------------
app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});