const express = require('express');
const router = express.Router();
const multer = require('multer');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const auth = require('../middleware/auth');
const Analysis = require('../models/Analysis');
const { parseResume } = require('../utils/parser');

// Multer memory storage configuration
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB limit
  fileFilter: (req, file, cb) => {
    const allowedMimeTypes = [
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/msword',
      'text/plain',
    ];
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only PDF, DOCX, and TXT are supported.'));
    }
  },
});

// Helper function to generate mock analysis for quick demonstration when API key is not set
function generateMockAnalysis(resumeText, jobDescription) {
  const commonSkills = [
    'React', 'JavaScript', 'CSS', 'HTML', 'Node.js', 'Express', 'MongoDB', 
    'SQL', 'Python', 'TypeScript', 'Git', 'Docker', 'AWS', 'REST APIs', 
    'Redux', 'Vue', 'Angular', 'Java', 'Spring Boot', 'C++', 'C#', '.NET',
    'PostgreSQL', 'SQLite', 'Prisma', 'Tailwind', 'Sass', 'Next.js', 'NextJS',
    'CI/CD', 'Jest', 'Mocha', 'GraphQL', 'Kubernetes', 'Firebase', 'Supabase'
  ];

  const resumeLower = resumeText.toLowerCase();
  const jdLower = jobDescription.toLowerCase();

  const matchedSkills = [];
  const missingSkills = [];

  commonSkills.forEach(skill => {
    const isMatchedInResume = resumeLower.includes(skill.toLowerCase());
    const isMatchedInJd = jdLower.includes(skill.toLowerCase());

    if (isMatchedInJd) {
      if (isMatchedInResume) {
        matchedSkills.push(skill);
      } else {
        missingSkills.push(skill);
      }
    }
  });

  // Calculate simulated match score based on overlaps
  let matchScore = 50; 
  if (matchedSkills.length + missingSkills.length > 0) {
    matchScore = Math.round((matchedSkills.length / (matchedSkills.length + missingSkills.length)) * 100);
  } else {
    // If no common skills detected, randomize score to look reasonable for testing
    matchScore = Math.floor(Math.random() * 30) + 55; // 55% to 85%
  }

  // In case no matched/missing skills were populated (empty inputs or non-technical), add defaults
  if (matchedSkills.length === 0 && missingSkills.length === 0) {
    matchedSkills.push('Communication', 'Problem Solving');
    missingSkills.push('Project Management', 'Technical Architecture');
  }

  // Deduce title
  let jobTitle = 'Software Engineer';
  if (jdLower.includes('frontend') || jdLower.includes('react') || jdLower.includes('vue')) {
    jobTitle = 'Frontend Engineer';
  } else if (jdLower.includes('backend') || jdLower.includes('node') || jdLower.includes('python')) {
    jobTitle = 'Backend Developer';
  } else if (jdLower.includes('full') || jdLower.includes('stack')) {
    jobTitle = 'Full Stack Developer';
  } else if (jdLower.includes('ui') || jdLower.includes('ux') || jdLower.includes('design')) {
    jobTitle = 'UI/UX Designer';
  } else if (jdLower.includes('manager') || jdLower.includes('product')) {
    jobTitle = 'Product Manager';
  }

  const suggestions = `
### Summary of Findings
Your resume shows solid experience in **${matchedSkills.join(', ') || 'core principles'}**, which directly align with this job posting. However, adding references to missing technical proficiencies and formatting improvements can optimize your resume score.

### Key Recommendations
- **Add Projects containing Missing Technologies:** Incorporate references or side projects highlighting **${missingSkills.slice(0, 3).join(', ') || 'key engineering practices'}** to satisfy ATS parser scans.
- **Quantify Project Metrics:** Rather than saying "responsible for writing APIs", use action verbs and impact metrics, e.g., *"Engineered 15+ REST API endpoints reducing database latency by 18%."*
- **Reformat Work Experience Bullets:** Restructure headings to list the company, role title, and timeline clearly. Place your technical skills section near the top of your resume layout.
`;

  const interviewQuestions = [
    `How do you handle state management or architectural patterns when building apps with ${matchedSkills[0] || 'your core stack'}?`,
    `The job listing mentions ${missingSkills[0] || 'advanced design patterns'} as a requirement. Can you describe your understanding of this topic and how you would apply it?`,
    `Tell me about a time you had to deliver a project on a tight deadline. How did you prioritize tasks and communicate hurdles to stakeholders?`
  ];

  return {
    jobTitle,
    matchScore,
    skillsAnalysis: {
      matchedSkills,
      missingSkills
    },
    suggestions,
    interviewQuestions
  };
}

// Helper function to call Gemini API
async function performGeminiAnalysis(resumeText, jobDescription) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your_gemini_api_key_here') {
    console.warn('GEMINI_API_KEY not set. Using simulated ATS analysis for demonstration.');
    return generateMockAnalysis(resumeText, jobDescription);
  }

  // Initialize Gemini client
  const genAI = new GoogleGenerativeAI(apiKey);
  // Using gemini-1.5-flash as default, fast and accurate
  const model = genAI.getGenerativeModel({
    model: 'gemini-1.5-flash',
    generationConfig: { responseMimeType: 'application/json' },
  });

  const prompt = `
You are an expert ATS (Applicant Tracking System) and technical recruiter.
Compare the following resume text with the job description. Analyze the skills, determine a match score (%), find skill gaps, and provide custom interview preparation questions.

Resume Text:
\"\"\"
${resumeText}
\"\"\"

Job Description:
\"\"\"
${jobDescription}
\"\"\"

You MUST respond with a JSON object in this exact format:
{
  "jobTitle": "Estimated job title or role name (e.g. Senior Frontend Engineer)",
  "matchScore": 85, // integer percentage matching score between 0 and 100
  "skillsAnalysis": {
    "matchedSkills": ["List of skills from the resume that match the job description"],
    "missingSkills": ["List of skills requested in the job description that are missing or weak in the resume"]
  },
  "suggestions": "Provide specific, actionable, markdown-formatted suggestions to improve the resume for this job description (e.g., add projects containing missing skills, improve action verbs, etc.).",
  "interviewQuestions": [
    "A custom technical question based on the job description to test a matched skill",
    "A custom technical question focusing on a missing skill or gap",
    "A behavioral/situational question suited for this candidate and role"
  ]
}
`;

  const result = await model.generateContent(prompt);
  const responseText = result.response.text();
  
  // Parse JSON response
  try {
    return JSON.parse(responseText);
  } catch (parseErr) {
    console.error('Gemini returned invalid JSON:', responseText);
    throw new Error('AI analysis completed, but response parsing failed.');
  }
}

// @route   POST api/analyze
// @desc    Upload, parse, and analyze resume against job description using Gemini AI
// @access  Private
router.post('/', auth, upload.single('resume'), async (req, res) => {
  try {
    const { jobDescription } = req.body;
    const file = req.file;

    if (!jobDescription || jobDescription.trim() === '') {
      return res.status(400).json({ message: 'Job description is required.' });
    }

    if (!file) {
      return res.status(400).json({ message: 'Resume file is required.' });
    }

    // 1. Extract text from resume
    let resumeText = '';
    try {
      resumeText = await parseResume(file.buffer, file.mimetype, file.originalname);
    } catch (parseErr) {
      return res.status(400).json({ message: `Failed to parse file: ${parseErr.message}` });
    }

    if (!resumeText || resumeText.trim() === '') {
      return res.status(400).json({ message: 'Could not extract text content from the uploaded resume.' });
    }

    // 2. Query Gemini API
    let analysisResult;
    try {
      analysisResult = await performGeminiAnalysis(resumeText, jobDescription);
    } catch (aiErr) {
      console.error('Gemini AI error:', aiErr);
      return res.status(500).json({ 
        message: 'AI analysis failed.', 
        error: aiErr.message 
      });
    }

    // 3. Save result to MongoDB
    const analysis = new Analysis({
      userId: req.userId,
      fileName: file.originalname,
      jobTitle: analysisResult.jobTitle || 'Extracted Role',
      jobDescription: jobDescription,
      matchScore: analysisResult.matchScore,
      skillsAnalysis: {
        matchedSkills: analysisResult.skillsAnalysis?.matchedSkills || [],
        missingSkills: analysisResult.skillsAnalysis?.missingSkills || [],
      },
      suggestions: analysisResult.suggestions || 'No recommendations generated.',
      interviewQuestions: analysisResult.interviewQuestions || [],
    });

    await analysis.save();

    res.status(201).json(analysis);
  } catch (err) {
    console.error('Server error in analyze route:', err);
    res.status(500).json({ message: 'Server error during analysis', error: err.message });
  }
});

// @route   GET api/analyze/history
// @desc    Get user's analysis history list (lightweight)
// @access  Private
router.get('/history', auth, async (req, res) => {
  try {
    const history = await Analysis.find({ userId: req.userId })
      .select('fileName jobTitle matchScore createdAt')
      .sort({ createdAt: -1 });
    res.json(history);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve history', error: err.message });
  }
});

// @route   GET api/analyze/:id
// @desc    Get specific analysis details
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const analysis = await Analysis.findOne({ _id: req.params.id, userId: req.userId });
    if (!analysis) {
      return res.status(404).json({ message: 'Analysis record not found' });
    }
    res.json(analysis);
  } catch (err) {
    res.status(500).json({ message: 'Failed to retrieve analysis details', error: err.message });
  }
});

// @route   DELETE api/analyze/:id
// @desc    Delete analysis history item
// @access  Private
router.delete('/:id', auth, async (req, res) => {
  try {
    const analysis = await Analysis.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!analysis) {
      return res.status(404).json({ message: 'Analysis record not found' });
    }
    res.json({ message: 'Analysis record deleted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete record', error: err.message });
  }
});

module.exports = router;
