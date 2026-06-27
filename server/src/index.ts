import 'dotenv/config'
import { setDefaultResultOrder } from 'dns'
setDefaultResultOrder('ipv4first')   // fix SRV lookup on Windows with IPv6 DNS
import express from 'express'
import cors from 'cors'
import { connectDB } from './lib/mongodb'
import { errorHandler } from './middleware/errorHandler'
import usersRouter     from './routes/users'
import workoutsRouter  from './routes/workouts'
import mealsRouter     from './routes/meals'
import myPlanRouter    from './routes/my-plan'
import aiRouter        from './routes/ai'
import progressRouter  from './routes/progress'
import exercisesRouter  from './routes/exercises'
import foodsRouter      from './routes/foods'
import scheduleRouter   from './routes/schedule'
import chatbotRouter    from './routes/chatbot'
import aiPlanRouter     from './routes/ai-plan'
import completionsRouter from './routes/completions'
import adminRouter      from './routes/admin'

const app = express()

app.use(cors({ origin: '*' }))
app.use(express.json())

app.get('/health', (_req, res) => res.json({ status: 'ok' }))

app.use('/api/users',     usersRouter)
app.use('/api/workouts',  workoutsRouter)
app.use('/api/meals',     mealsRouter)
app.use('/api/plan',      myPlanRouter)
app.use('/api/ai',        aiRouter)
app.use('/api/progress',  progressRouter)
app.use('/api/exercises', exercisesRouter)
app.use('/api/foods',     foodsRouter)
app.use('/api/schedule',  scheduleRouter)
app.use('/api/chatbot',   chatbotRouter)
app.use('/api/ai-plan',    aiPlanRouter)
app.use('/api/completions', completionsRouter)
app.use('/api/admin',      adminRouter)

app.use(errorHandler)

const PORT = process.env.PORT ?? 3001
const HOST = process.env.HOST ?? '0.0.0.0'

connectDB()
  .then(() => {
    app.listen(Number(PORT), HOST, () => console.log(`Server running on http://${HOST}:${PORT}`))
  })
  .catch(err => {
    console.error('Failed to connect to MongoDB:', err)
    process.exit(1)
  })
