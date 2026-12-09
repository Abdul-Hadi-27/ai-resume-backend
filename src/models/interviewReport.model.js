const mongoose = require("mongoose");

/**
 * jod description schema:string
 * resume text:string
 * self description
 * matchScore:Number
 *
 *
 * Technical Questions:
 * [{
 * question:"",
 * intention:""
 * answer:"",
 * }]
 * Behaviour Questions:[{
 * question:"",
 * intention:""
 * answer:"",}]
 * Skill gaps:[{
 * skill:""
 * severity:{
 * type :String,
 * enum:["low,"medium","high"]}
 * }]
 * preparation plan:[{
 * day:Number,
 * focus:String,
 * tasks:[String]
 * }]
 *
 *
 */
const technicalQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "technical Question is required"],
    },
    intention: {
      type: String,
      required: [true, "intention is required"],
    },
    answer: {
      type: String,
      required: [true, "answer is required"],
    },
  },
  {
    _id: false,
  },
);

const behaviourQuestionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: [true, "Behaviour Question is required"],
    },
    intention: {
      type: String,
      required: [true, "intention is required"],
    },
    answer: {
      type: String,
      required: [true, "answer is required"],
    },
  },
  {
    _id: false,
  },
);

const skillGapSchema = new mongoose.Schema(
  {
    skill: {
      type: String,
      required: true,
    },
 severity: {
  level: {
    type: String,
    enum: ["low", "medium", "high"],
    required: true,
  },
  description: {
    type: String,
    required: true,
  },
},
  },
  {
    _id: false,
  },
);

const preparationPlanSchema = new mongoose.Schema(
  {
    day: {
      type: Number,
      required: [true, "Day is required"],
    },
    focus: {
      type: String,
      required: [true, "Focus is required"],
    },
    tasks: [
      {
        type: String,
        required: [true, "Task is required"],
      },
    ],
  },
  {
    _id: false,
  },
);

const interviewReportSchema = new mongoose.Schema(
  {
    jobDescription: {
      type: String,
      required: [true, "Job description is required"],
    },
    resume: {
      type: String,
    },
    selfDescription: {
      type: String,
    },
    matchScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    technicalQuestions: [technicalQuestionSchema],
    behaviourQuestions: [behaviourQuestionSchema],
    skillGaps: [skillGapSchema],
    preparationPlan: [preparationPlanSchema],
    user:{
      type:mongoose.Schema.Types.ObjectId,
      ref:"users"
    },title:{
      type: String,
      required: [true, "Job Title is required"],
      description: "Title of the interview report"
    }
  },
  {
    timestamps: true,
  },
);



const interviewReportModel = mongoose.model(
  "InterviewReport",
  interviewReportSchema,
);


module.exports = interviewReportModel;