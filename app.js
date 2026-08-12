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
//STAGE 0: CREATING TABLE AND SEEDING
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
}catch(error){
    console.error(`CRITICAL ERROR: ${error.message}`);
    process.exit(1); //if database init crashes, server stops automatically
}
//------------------------------
//      CONNECTION
//------------------------------

app.listen(PORT, () => {
    console.log(`Server is running at http://localhost:${PORT}`);
});