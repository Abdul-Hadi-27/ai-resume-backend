const pdfParse = require("pdf-parse");
const {
  generateInterviewReport,
  generateResumePdf,
} = require("../services/ai.service");
const interviewReportModel = require("../models/interviewReport.model");

async function generateInterviewReportController(req, res) {
  const resumeContent = await new pdfParse.PDFParse(
    Uint8Array.from(req.file.buffer),
  ).getText();

  const { selfDescription, jobDescription } = req.body;

  const interviewReportByAi = await generateInterviewReport({
    resume: resumeContent.text,
    selfDescription,
    jobDescription,
  });
  // console.log("AI GENERATED DATA:", interviewReportByAi);
  const interviewReport = await interviewReportModel.create({
    user: req.user.id,
    resume: resumeContent.text,
    selfDescription,
    jobDescription,
    ...interviewReportByAi,
  });

  res.status(201).json({
    message: "Interview report generated successfully",
    interviewReport,
  });
}
/**
 * @route GET /api/interview/report/:interviewId
 * @description get interview report by ID
 * @access private
 */

async function getInterviewReportByIdController(req, res) {
  const { interviewId } = req.params;
  const interviewReport = await interviewReportModel.findOne({
    _id: interviewId,
    user: req.user.id,
  });

  if (!interviewReport) {
    return res.status(404).json({
      message: "Interview report not found",
    });
  }

  res.status(200).json({
    message: "Interview report fetched successfully",
    interviewReport,
  });
}
/**
 * @route GET /api/interview/
 * @description get all interview reports of logged-in user
 * @access private
 *
 */
async function getAllInterviewReportsController(req, res) {
  const interviewReports = await interviewReportModel
    .find({ user: req.user.id })
    .sort({ createdAt: -1 })
    .select(
      "-resume -selfDescription -__v -technicalQuestions -behaviourQuestions -skillGaps -preparationPlan",
    ); // Exclude the resume and selfDescription fields from the response

  res.status(200).json({
    message: "All interview reports fetched successfully",
    interviewReports,
  });
}

/**
 * @description: This module exports the controller functions for handling interview report-related operations, including generating a new interview report, fetching an interview report by ID, and retrieving all interview reports for the logged-in user.
 */

async function generateResumePdfController(req, res) {
  const { interviewReportId } = req.params;
  const interviewReport = await interviewReportModel.findOne({
    _id: interviewReportId,
    user: req.user.id,
  });
  if (!interviewReport) {
    return res.status(404).json({
      message: "Interview report not found",
    });
  }
  const { resume, selfDescription, jobDescription } = interviewReport;
  const pdfBuffer = await generateResumePdf({
    resume,
    selfDescription,
    jobDescription,
  });
  res.set({
    "Content-Type": "application/pdf",
    "Content-Disposition": `attachment; filename=resume_${interviewReportId}.pdf`,
  });
  res.send(pdfBuffer);
  //   res.status(200).json({
  //     message: "Resume PDF generated successfully",
  //     interviewReport,
  // });
}

module.exports = {
  generateInterviewReportController,
  getInterviewReportByIdController,
  getAllInterviewReportsController,
  generateResumePdfController,
};
