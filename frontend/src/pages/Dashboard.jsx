import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  FileText,
  X,
  Briefcase,
  Sparkles,
  History,
  LogOut,
  Sun,
  Moon,
  ChevronLeft,
  Menu,
  Trash2,
  Download,
  CheckCircle2,
  AlertCircle,
  TrendingUp,
  BookOpen,
  ArrowRight
} from 'lucide-react';

function Dashboard({ user, token, logout, theme, toggleTheme, showNotification }) {
  // Sidebar State
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // File Upload & Input State
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const fileInputRef = useRef(null);

  // Analysis State
  const [activeAnalysis, setActiveAnalysis] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [analysisStep, setAnalysisStep] = useState(0); // 0: Idle, 1: Parsing, 2: AI Analyzing, 3: Structuring

  // Details Tabs
  const [activeTab, setActiveTab] = useState('skills'); // 'skills' | 'suggestions' | 'questions'

  // Fetch history on mount
  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch('/api/analyze/history', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setHistory(data);
      }
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const loadAnalysisDetails = async (id) => {
    try {
      const res = await fetch(`/api/analyze/${id}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setActiveAnalysis(data);
        // Reset tab to default
        setActiveTab('skills');
        // Scroll to results
        setTimeout(() => {
          document.getElementById('results-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } else {
        showNotification('Failed to load analysis details.', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to fetch details.', 'error');
    }
  };

  const deleteHistoryItem = async (e, id) => {
    e.stopPropagation(); // Prevent loading details
    if (!window.confirm('Are you sure you want to delete this analysis from your history?')) return;

    try {
      const res = await fetch(`/api/analyze/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        showNotification('Record deleted.', 'success');
        setHistory(history.filter((item) => item._id !== id));
        if (activeAnalysis?._id === id) {
          setActiveAnalysis(null);
        }
      } else {
        showNotification('Failed to delete.', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Error deleting record.', 'error');
    }
  };

  // Drag & Drop handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      validateAndSetFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      validateAndSetFile(e.target.files[0]);
    }
  };

  const validateAndSetFile = (uploadedFile) => {
    const allowedExtensions = ['pdf', 'docx', 'doc', 'txt'];
    const fileExtension = uploadedFile.name.split('.').pop().toLowerCase();
    
    if (!allowedExtensions.includes(fileExtension)) {
      showNotification('Unsupported format. Please upload PDF, DOCX, or TXT.', 'error');
      return;
    }

    if (uploadedFile.size > 5 * 1024 * 1024) {
      showNotification('File size exceeds 5MB limit.', 'error');
      return;
    }

    setFile(uploadedFile);
  };

  const triggerFileSelect = () => {
    fileInputRef.current.click();
  };

  const handleAnalyze = async () => {
    if (!file) {
      showNotification('Please upload a resume first.', 'error');
      return;
    }
    if (!jobDescription.trim()) {
      showNotification('Please enter a job description.', 'error');
      return;
    }

    setAnalyzing(true);
    setAnalysisStep(1); // Stage 1: Parsing resume

    // Simple visual delay to make processing steps feel premium and believable
    const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

    try {
      const formData = new FormData();
      formData.append('resume', file);
      formData.append('jobDescription', jobDescription);

      // We trigger the backend request and simulate step changes
      const uploadPromise = fetch('/api/analyze', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      await delay(1200);
      setAnalysisStep(2); // Stage 2: AI evaluation

      await delay(1500);
      setAnalysisStep(3); // Stage 3: Structuring responses

      const res = await uploadPromise;
      const data = await res.json();

      if (res.ok) {
        setActiveAnalysis(data);
        setHistory([
          {
            _id: data._id,
            fileName: data.fileName,
            jobTitle: data.jobTitle,
            matchScore: data.matchScore,
            createdAt: data.createdAt,
          },
          ...history,
        ]);
        showNotification('Resume analysis completed successfully!', 'success');
        // Reset file and job inputs
        setFile(null);
        setJobDescription('');
      } else {
        showNotification(data.message || 'Analysis failed. Please check your credentials.', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('An error occurred during analysis.', 'error');
    } finally {
      setAnalyzing(false);
      setAnalysisStep(0);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  // Custom helper to format Markdown elements (Bullet list, bold text, headings) into HTML
  const renderMarkdown = (text) => {
    if (!text) return '';
    
    // Replace markdown headings
    let formattedText = text.replace(/### (.*?)\n/g, '<h3>$1</h3>');
    formattedText = formattedText.replace(/## (.*?)\n/g, '<h3>$1</h3>');
    
    // Replace bold text
    formattedText = formattedText.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    
    // Replace bullet points
    formattedText = formattedText.replace(/^\s*[-*]\s+(.*?)$/gm, '<li>$1</li>');
    
    // Group adjacent <li> elements into <ul>
    formattedText = formattedText.replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>');
    
    // Replace paragraphs (separated by empty lines)
    formattedText = formattedText.split('\n\n').map(p => {
      if (!p.trim()) return '';
      if (p.startsWith('<h3>') || p.startsWith('<ul>') || p.startsWith('<li>')) return p;
      return `<p>${p}</p>`;
    }).join('\n');

    return <div className="markdown-wrapper" dangerouslySetInnerHTML={{ __html: formattedText }} />;
  };

  // Helper for match score styling and text
  const getScoreInfo = (score) => {
    if (score >= 80) return { class: 'high', label: 'Strong Match', desc: 'Excellent candidate alignment with target requirements.' };
    if (score >= 50) return { class: 'med', label: 'Moderate Match', desc: 'Good baseline skills, but key experience gaps present.' };
    return { class: 'low', label: 'Weak Match', desc: 'Substantial skill gaps detected. Requires resume modification.' };
  };

  const activeScoreInfo = activeAnalysis ? getScoreInfo(activeAnalysis.matchScore) : null;

  return (
    <div className="dashboard-container">
      {/* 1. Sidebar History */}
      <aside className={`sidebar-history ${sidebarOpen ? '' : 'collapsed'}`}>
        <div className="sidebar-header">
          <span className="sidebar-title">
            <History size={18} /> Analysis History
          </span>
          <button className="close-sidebar-btn" onClick={() => setSidebarOpen(false)}>
            <ChevronLeft size={20} />
          </button>
        </div>

        <div className="history-list">
          {historyLoading ? (
            <div className="history-empty">Loading history...</div>
          ) : history.length === 0 ? (
            <div className="history-empty">No analyses performed yet.</div>
          ) : (
            history.map((item) => {
              const scoreInfo = getScoreInfo(item.matchScore);
              const isActive = activeAnalysis?._id === item._id;
              const formattedDate = new Date(item.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              });

              return (
                <button
                  key={item._id}
                  className={`history-item ${isActive ? 'active' : ''}`}
                  onClick={() => loadAnalysisDetails(item._id)}
                >
                  <div className="history-meta">
                    <span className="history-role" title={item.jobTitle}>
                      {item.jobTitle}
                    </span>
                    <span className={`history-score ${scoreInfo.class}`}>{item.matchScore}%</span>
                  </div>
                  <div className="history-file">
                    <FileText size={12} />
                    <span>{item.fileName}</span>
                  </div>
                  <div className="history-date-row">
                    <span className="history-date">{formattedDate}</span>
                    <button
                      className="delete-history-btn"
                      onClick={(e) => deleteHistoryItem(e, item._id)}
                      title="Delete record"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* 2. Main Work Area */}
      <main className="dashboard-main">
        {/* Header */}
        <header className="dashboard-header">
          <div className="header-left">
            {!sidebarOpen && (
              <button className="toggle-history-btn" onClick={() => setSidebarOpen(true)} title="Show History">
                <Menu size={20} />
              </button>
            )}
            <h2 className="logo-title">ResuScan AI</h2>
          </div>

          <div className="header-right">
            <button className="header-btn" onClick={toggleTheme} aria-label="Toggle Theme">
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              <span>{theme === 'dark' ? 'Light Mode' : 'Dark Mode'}</span>
            </button>

            <div className="user-badge">
              <div className="avatar">
                {user?.username ? user.username.substring(0, 2) : 'US'}
              </div>
              <span>{user?.username}</span>
            </div>

            <button className="header-btn logout-btn" onClick={logout}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </header>

        {/* Dashboard Body Content */}
        <div className="dashboard-content">
          {/* Top Row: Input Panels */}
          <section className="input-grid">
            {/* Left Column: File Upload */}
            <div className="panel">
              <h3 className="panel-title">
                <FileText size={20} className="file-icon-success" /> Upload Resume
              </h3>
              
              {!file ? (
                <div
                  className={`file-dropzone ${dragActive ? 'drag-active' : ''}`}
                  onDragEnter={handleDrag}
                  onDragOver={handleDrag}
                  onDragLeave={handleDrag}
                  onDrop={handleDrop}
                  onClick={triggerFileSelect}
                >
                  <input
                    type="file"
                    className="file-input-hidden"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    accept=".pdf,.docx,.doc,.txt"
                  />
                  <div className="dropzone-icon-wrapper">
                    <Upload size={28} />
                  </div>
                  <p className="dropzone-text">
                    Drag and drop file here, or <strong>browse files</strong>
                  </p>
                  <p className="dropzone-hint">Supports PDF, DOCX, or TXT (Max. 5MB)</p>
                </div>
              ) : (
                <div className="selected-file-card">
                  <div className="file-info">
                    <FileText size={24} className="file-icon-success" />
                    <div className="file-details">
                      <span className="file-name" title={file.name}>
                        {file.name}
                      </span>
                      <span className="file-size">
                        {(file.size / (1024 * 1024)).toFixed(2)} MB
                      </span>
                    </div>
                  </div>
                  <button className="remove-file-btn" onClick={() => setFile(null)} title="Remove file">
                    <X size={18} />
                  </button>
                </div>
              )}
            </div>

            {/* Right Column: Job Description */}
            <div className="panel">
              <h3 className="panel-title">
                <Briefcase size={20} style={{ color: 'var(--accent-blue)' }} /> Job Description
              </h3>
              <div className="textarea-wrapper">
                <textarea
                  className="job-textarea"
                  placeholder="Paste the job listing/requirements here to evaluate skills compatibility..."
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                ></textarea>
                <span className="word-counter">
                  {jobDescription.trim() === '' ? 0 : jobDescription.trim().split(/\s+/).length} words
                </span>
              </div>
            </div>
          </section>

          {/* Action Trigger Button */}
          <div className="analyze-btn-container">
            <button
              className="analyze-btn"
              onClick={handleAnalyze}
              disabled={analyzing || !file || !jobDescription.trim()}
            >
              <Sparkles size={20} />
              {analyzing ? 'Processing...' : 'Run Compatibility Scan'}
            </button>
          </div>

          {/* 3. Results Section */}
          {activeAnalysis && (
            <section id="results-section" className="results-section">
              <hr style={{ border: 'none', borderTop: '1px solid var(--border-glass)' }} />
              
              <div className="results-header-row">
                <div>
                  <h2 className="results-title">ATS Match Results</h2>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '4px' }}>
                    Analyzed: {activeAnalysis.fileName} for <strong>{activeAnalysis.jobTitle}</strong>
                  </p>
                </div>
                <button className="export-pdf-btn" onClick={handlePrint}>
                  <Download size={16} /> Export Analysis Report (PDF)
                </button>
              </div>

              <div className="results-grid">
                {/* Score Summary Left */}
                <div className="panel score-card">
                  <h3 className="panel-title">Match Score</h3>
                  
                  {/* Radial progress ring */}
                  <div className="score-chart-container">
                    <svg viewBox="0 0 36 36" className="circular-chart">
                      <path
                        className="circle-bg"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      <path
                        className={`circle ${activeScoreInfo.class}`}
                        strokeDasharray={`${activeAnalysis.matchScore}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="score-text-overlay">
                      <span className="score-number">{activeAnalysis.matchScore}%</span>
                      <span className="score-label">Compatibility</span>
                    </div>
                  </div>

                  <span className={`score-verdict ${activeScoreInfo.class}`}>{activeScoreInfo.label}</span>
                  <p className="score-desc">{activeScoreInfo.desc}</p>
                </div>

                {/* Structured Tabs System */}
                <div className="panel details-card">
                  <div className="tabs-header">
                    <button
                      className={`tab-btn ${activeTab === 'skills' ? 'active' : ''}`}
                      onClick={() => setActiveTab('skills')}
                    >
                      <TrendingUp size={16} /> Skills Comparison
                    </button>
                    <button
                      className={`tab-btn ${activeTab === 'suggestions' ? 'active' : ''}`}
                      onClick={() => setActiveTab('suggestions')}
                    >
                      <Sparkles size={16} /> Resume Suggestions
                    </button>
                    <button
                      className={`tab-btn ${activeTab === 'questions' ? 'active' : ''}`}
                      onClick={() => setActiveTab('questions')}
                    >
                      <BookOpen size={16} /> Interview Prep Q&A
                    </button>
                  </div>

                  <div className="tab-pane-content">
                    {/* Skills Tab */}
                    {activeTab === 'skills' && (
                      <div className="skills-comparison-grid">
                        <div className="skills-column">
                          <h4 className="skills-column-title matched">
                            <CheckCircle2 size={16} /> Matched Skills ({activeAnalysis.skillsAnalysis?.matchedSkills?.length || 0})
                          </h4>
                          <div className="skills-tags-wrapper">
                            {activeAnalysis.skillsAnalysis?.matchedSkills?.length > 0 ? (
                              activeAnalysis.skillsAnalysis.matchedSkills.map((skill, i) => (
                                <span key={i} className="skill-badge matched">
                                  ✓ {skill}
                                </span>
                              ))
                            ) : (
                              <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                None detected. Modify your resume to match the JD keywords.
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="skills-column">
                          <h4 className="skills-column-title missing">
                            <AlertCircle size={16} /> Missing Keywords ({activeAnalysis.skillsAnalysis?.missingSkills?.length || 0})
                          </h4>
                          <div className="skills-tags-wrapper">
                            {activeAnalysis.skillsAnalysis?.missingSkills?.length > 0 ? (
                              activeAnalysis.skillsAnalysis.missingSkills.map((skill, i) => (
                                <span key={i} className="skill-badge missing">
                                  + {skill}
                                </span>
                              ))
                            ) : (
                              <span style={{ color: 'var(--accent-success)', fontSize: '0.85rem', fontWeight: 600 }}>
                                Perfect! No missing key skills found.
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Suggestions Tab */}
                    {activeTab === 'suggestions' && (
                      <div className="suggestions-rich-container">
                        {renderMarkdown(activeAnalysis.suggestions)}
                      </div>
                    )}

                    {/* Interview Prep Tab */}
                    {activeTab === 'questions' && (
                      <div className="questions-list">
                        {activeAnalysis.interviewQuestions && activeAnalysis.interviewQuestions.length > 0 ? (
                          activeAnalysis.interviewQuestions.map((q, idx) => (
                            <div className="question-item" key={idx}>
                              <div className="question-number">{idx + 1}</div>
                              <div className="question-text">{q}</div>
                            </div>
                          ))
                        ) : (
                          <p style={{ color: 'var(--text-muted)', textAlign: 'center' }}>
                            No interview questions available.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Multi-stage interactive loading overlay */}
      {analyzing && (
        <div className="analyzer-loading-overlay">
          <div className="loader-card">
            <div className="spinner"></div>
            <div>
              <h4 style={{ fontSize: '1.2rem', fontWeight: 700 }}>ResuScan AI Engine Active</h4>
              <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '6px' }}>
                Analyzing your resume compatibility against the role.
              </p>
            </div>
            
            <div className="loading-steps">
              <div className={`loading-step ${analysisStep === 1 ? 'active' : analysisStep > 1 ? 'completed' : 'pending'}`}>
                <span>1. Parsing resume text</span>
                {analysisStep === 1 && <div className="step-loader-spin"></div>}
                {analysisStep > 1 && <span className="step-check">✓</span>}
              </div>

              <div className={`loading-step ${analysisStep === 2 ? 'active' : analysisStep > 2 ? 'completed' : 'pending'}`}>
                <span>2. Evaluating technical skill compatibility (Gemini AI)</span>
                {analysisStep === 2 && <div className="step-loader-spin"></div>}
                {analysisStep > 2 && <span className="step-check">✓</span>}
              </div>

              <div className={`loading-step ${analysisStep === 3 ? 'active' : analysisStep > 3 ? 'completed' : 'pending'}`}>
                <span>3. Formulating suggestions & interview prep Q&A</span>
                {analysisStep === 3 && <div className="step-loader-spin"></div>}
                {analysisStep > 3 && <span className="step-check">✓</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Dashboard;
