
import mongoose, { Schema } from "mongoose"
import dotenv from "dotenv";
dotenv.config();


mongoose.connect(process.env.MONGO_URL!);

const jobSchema = new Schema({

  language : {
    type: String,
    required : true
  },
  code : {
    type: String,
    required : true
  },
  stdin : {
    type: String
  },
  stdout : {
    type: String
  },
  stderr:{
    type :String
  },
  status:{
    type : String,
    enum: ["pending", "running", "completed", "failed"],
    default: "pending",
  }
},{
  timestamps: true
})


export const Job = mongoose.model("Job",jobSchema);