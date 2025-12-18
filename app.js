const express = require('express')
const path = require('path')
const {open} = require('sqlite')
const sqlite3 = require('sqlite3')
const app = express()

app.use(express.json())

const dbPath = path.join(__dirname, 'todoApplication.db')
let db = null

const initializeDBAndServer = async () => {
  try {
    db = await open({
      filename: dbPath,
      driver: sqlite3.Database,
    })
    app.listen(3000, () => {
      console.log('Server Running at http://localhost:3000/')
    })
  } catch (e) {
    console.log(`DB Error: ${e.message}`)
    process.exit(1)
  }
}

initializeDBAndServer()

const hasPriorityAndStatusProperties = requestQuery => {
  return (
    requestQuery.priority !== undefined && requestQuery.status !== undefined
  )
}
const hasPriorityProperty = requestQuery => {
  return requestQuery.priority !== undefined
}
const hasStatusProperty = requestQuery => {
  return requestQuery.status !== undefined
}

// API 1: GET todos with filters
app.get('/todos/', async (request, response) => {
  const {search_q = '', priority, status} = request.query
  let getTodosQuery = ''
  const queryParams = []

  switch (true) {
    case hasPriorityAndStatusProperties(request.query):
      getTodosQuery = `
        SELECT * FROM todo
        WHERE todo LIKE ? AND status = ? AND priority = ?;`
      queryParams.push(`%${search_q}%`, status, priority)
      break

    case hasPriorityProperty(request.query):
      getTodosQuery = `
        SELECT * FROM todo
        WHERE todo LIKE ? AND priority = ?;`
      queryParams.push(`%${search_q}%`, priority)
      break

    case hasStatusProperty(request.query):
      getTodosQuery = `
        SELECT * FROM todo
        WHERE todo LIKE ? AND status = ?;`
      queryParams.push(`%${search_q}%`, status)
      break

    default:
      getTodosQuery = `
        SELECT * FROM todo
        WHERE todo LIKE ?;`
      queryParams.push(`%${search_q}%`)
  }

  const data = await db.all(getTodosQuery, queryParams)
  response.send(data)
})

// API 2: GET todo by ID
app.get('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const getTodoQuery = `SELECT * FROM todo WHERE id = ?;`
  const todo = await db.get(getTodoQuery, [todoId])
  response.send(todo)
})

// API 3: POST new todo
app.post('/todos/', async (request, response) => {
  const {id, todo, priority, status} = request.body
  const addTodoQuery = `
    INSERT INTO todo (id, todo, priority, status)
    VALUES (?, ?, ?, ?);`
  await db.run(addTodoQuery, [id, todo, priority, status])
  response.send('Todo Successfully Added')
})

// API 4: PUT update todo
app.put('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const requestBody = request.body
  let updateCol = ''

  if (requestBody.status !== undefined) {
    updateCol = 'Status'
  } else if (requestBody.priority !== undefined) {
    updateCol = 'Priority'
  } else if (requestBody.todo !== undefined) {
    updateCol = 'Todo'
  }

  const getPreviousQuery = `SELECT * FROM todo WHERE id = ?;`
  const previousTodo = await db.get(getPreviousQuery, [todoId])

  const {
    todo = previousTodo.todo,
    priority = previousTodo.priority,
    status = previousTodo.status,
  } = request.body

  const updateTodoQuery = `
    UPDATE todo
    SET todo = ?, priority = ?, status = ?
    WHERE id = ?;`
  await db.run(updateTodoQuery, [todo, priority, status, todoId])
  response.send(`${updateCol} Updated`)
})

// API 5: DELETE todo
app.delete('/todos/:todoId/', async (request, response) => {
  const {todoId} = request.params
  const deleteQuery = `DELETE FROM todo WHERE id = ?;`
  await db.run(deleteQuery, [todoId])
  response.send('Todo Deleted')
})

module.exports = app
