
import express from "express";
import { Redis } from '@upstash/redis'
import { Job } from "./db.js";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import cors from "cors";
dotenv.config();


const app = express();

app.use(cors({
  origin: "http://localhost:5173",
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());


const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});


app.post('/submission', async (req , res)=>{
  // fetching data 
  const {language,code,stdin=""} = req.body;

  // adding data to db
  const newJob = Job.create({
    language,
    code,
    stdin
  })
  // fetching job id
  const newJobId = (await newJob)._id;
  console.log("jobb",(await newJob)._id.toString());

  //send job id into redis
  await redis.lpush("submission-queue", newJobId.toString());

  res.cookie("jobId", newJobId.toString(), {
      httpOnly: true,
      sameSite: "lax",
      secure: false,
  });

  res.json({
    "message" : "SUMITTED"
  })

})


app.get("/get-res" ,async(req , res)=>{

  const {jobId} =  req.cookies;
  console.log("mmmmmmm",req.cookies);
  

  const job = await Job.findOne({
    _id :jobId
  })

  res.json(job)
})









app.listen(3000 ,()=>{
  console.log("connected to main server")
})