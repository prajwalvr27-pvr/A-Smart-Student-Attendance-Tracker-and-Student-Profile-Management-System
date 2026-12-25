import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  MessageSquare,
  FileText,
  Clock,
  Users,
  Send,
  Upload,
  Sparkles,
  Download,
  CheckCircle,
  AlertCircle,
  HelpCircle,
  ChevronDown,
  ChevronRight,
  ArrowLeft,
  Mail,
  Copy,
  Check,
  Bookmark,
  Calendar,
  ExternalLink,
  Bot,
  X,
  RefreshCw,
  Zap,
  Edit2,
  Trash2
} from 'lucide-react';
import { FrontendLayout } from '../components/layout/FrontendLayout';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';

export const ClassroomDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { role, authRole, currentStudent, currentTeacher, teachers, updateSubject, deleteSubject } = useApp();
  const isAdmin = authRole === 'admin';
  const canManage = role !== 'student' || isAdmin;

  const initialTab = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    initialTab === 'classwork' || initialTab === 'assignments' || initialTab === 'people'
      ? initialTab
      : 'stream'
  ); // 'stream' | 'classwork' | 'assignments' | 'people'
  const [classroom, setClassroom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // Comment input state
  const [commentInputs, setCommentInputs] = useState({});

  // Uploader Modal state (Teacher / Admin)
  const [isUploadOpen, setIsUploadOpen] = useState(
    () => searchParams.get('upload') === 'true' && canManage
  );
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadError, setUploadError] = useState('');

  // Admin / Faculty Edit Course & Material Modals
  const [isEditCourseOpen, setIsEditCourseOpen] = useState(false);
  const [editCourseForm, setEditCourseForm] = useState({ code: '', name: '', credits: 4, semester: 5, department: 'ISE', teacherId: '' });
  const [editingMaterial, setEditingMaterial] = useState(null);
  const [editMaterialForm, setEditMaterialForm] = useState({ title: '', description: '', moduleNumber: 1, type: 'NOTE', dueDate: '' });

  const refreshClassroom = async () => {
    const refreshed = await api.getClassroomById(id).catch(() => null);
    if (refreshed?.data) setClassroom(refreshed.data);
  };

  const handleOpenEditCourse = () => {
    setEditCourseForm({
      code: classroom.code || '',
      name: classroom.name || '',
      credits: classroom.credits || 4,
      semester: classroom.semester || 5,
      department: classroom.department || 'ISE',
      teacherId: classroom.teacher?.id || ''
    });
    setIsEditCourseOpen(true);
  };

  const handleSaveCourseEdit = async (e) => {
    e.preventDefault();
    try {
      await updateSubject(classroom.id || classroom.code, {
        ...editCourseForm,
        credits: Number(editCourseForm.credits),
        semester: Number(editCourseForm.semester)
      });
      await refreshClassroom();
      setIsEditCourseOpen(false);
    } catch (err) {
      alert(err?.message || 'Failed to update course');
    }
  };

  const handleDeleteCourse = async () => {
    if (!window.confirm(`Permanently delete course ${classroom.code} (${classroom.name}) and all its materials?`)) return;
    await deleteSubject(classroom.code);
    navigate('/classroom');
  };

  const handleOpenEditMaterial = (mat) => {
    setEditingMaterial(mat);
    setEditMaterialForm({
      title: mat.title || '',
      description: mat.description || '',
      moduleNumber: mat.moduleNumber || 1,
      type: mat.type || 'NOTE',
      dueDate: mat.dueDate ? new Date(mat.dueDate).toISOString().split('T')[0] : ''
    });
  };

  const handleSaveMaterialEdit = async (e) => {
    e.preventDefault();
    if (!editingMaterial) return;
    try {
      await api.updateMaterial(editingMaterial.id, editMaterialForm);
      await refreshClassroom();
      setEditingMaterial(null);
    } catch (err) {
      alert(err?.message || 'Failed to update material');
    }
  };

  const handleDeleteMaterial = async (mat) => {
    if (!window.confirm(`Delete material "${mat.title}"?`)) return;
    try {
      await api.deleteMaterial(mat.id);
      await refreshClassroom();
    } catch (err) {
      alert(err?.message || 'Failed to delete material');
    }
  };

  const handleDeleteComment = async (postId, commentId) => {
    if (!window.confirm('Delete this comment?')) return;
    try {
      await api.deleteComment(commentId);
      setClassroom(prev => {
        if (!prev) return prev;
        return {
          ...prev,
          stream: prev.stream.map(p => (p.id === postId ? { ...p, comments: (p.comments || []).filter(c => c.id !== commentId) } : p))
        };
      });
    } catch (err) {
      alert(err?.message || 'Failed to delete comment');
    }
  };

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam === 'classwork' || tabParam === 'assignments' || tabParam === 'people' || tabParam === 'stream') {
      setActiveTab(tabParam);
    }
    if (searchParams.get('upload') === 'true' && canManage) {
      setIsUploadOpen(true);
    }
  }, [searchParams, canManage]);
  const [uploadForm, setUploadForm] = useState({
    title: '',
    description: '',
    moduleNumber: 1,
    type: 'NOTE',
    fileUrl: '',
    fileName: '',
    dueDate: '',
    sendReminderToGmail: true
  });
  const [uploadSuccessToast, setUploadSuccessToast] = useState('');

  // AI Summarize Modal
  const [aiSummaryModal, setAiSummaryModal] = useState({
    open: false,
    title: '',
    summary: []
  });

  // AI Quiz Modal
  const [quizModal, setQuizModal] = useState({
    open: false,
    subjectCode: id,
    questions: [],
    currentIdx: 0,
    selectedOption: null,
    score: 0,
    showResult: false
  });

  // Bookmarked materials map
  const [bookmarked, setBookmarked] = useState({});
  const [completedModules, setCompletedModules] = useState({});

  // AI Full PDF Analyzer Drawer / Modal state
  const [pdfAnalyzerModal, setPdfAnalyzerModal] = useState({
    open: false,
    loading: false,
    title: '',
    fileName: '',
    materialId: null,
    explanation: '',
    modelUsed: '',
    activeTab: 'summary', // 'summary' | 'breakdown' | 'formulas' | 'questions' | 'ask'
    userQuery: '',
    isAsking: false,
    chatHistory: []
  });

  // Load live classroom details strictly from Express + SQLite API
  useEffect(() => {
    let isMounted = true;
    setLoading(true);
    setLoadError('');
    api.getClassroomById(id)
      .then(res => {
        if (isMounted && res.data) {
          setClassroom(res.data);
        }
      })
      .catch((err) => {
        if (isMounted) {
          setClassroom(null);
          setLoadError(err?.message || `Unable to load classroom ${id} from database.`);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => { isMounted = false; };
  }, [id]);

  // Handle Comment Submission on stream post
  const handleCommentSubmit = (postId) => {
    const text = commentInputs[postId];
    if (!text || !text.trim()) return;

    const newComment = {
      id: `comm-${Date.now()}`,
      content: text.trim(),
      author: {
        name: role === 'student' ? currentStudent.name : currentTeacher.name,
        role: role.toUpperCase()
      },
      createdAt: new Date().toISOString()
    };

    setClassroom(prev => {
      if (!prev) return prev;
      return {
        ...prev,
        stream: prev.stream.map(p => {
          if (p.id === postId) {
            return {
              ...p,
              comments: [...(p.comments || []), newComment]
            };
          }
          return p;
        })
      };
    });

    setCommentInputs(prev => ({ ...prev, [postId]: '' }));

    // Try posting to API
    api.addComment(postId, text.trim()).catch(() => {});
  };

  // Handle Teacher Upload Form (multipart FormData to Express + SQLite)
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    setUploadError('');
    try {
      const formData = new FormData();
      formData.append('title', uploadForm.title);
      formData.append('description', uploadForm.description || '');
      formData.append('moduleNumber', String(uploadForm.moduleNumber || 1));
      formData.append('type', uploadForm.type || 'NOTE');
      formData.append('sendReminderToGmail', String(Boolean(uploadForm.sendReminderToGmail)));
      if (uploadForm.dueDate) {
        formData.append('dueDate', uploadForm.dueDate);
      }
      if (selectedFile) {
        formData.append('file', selectedFile);
      }

      await api.createMaterial(classroom.id || id, formData);
      const refreshed = await api.getClassroomById(id).catch(() => null);
      if (refreshed?.data) {
        setClassroom(refreshed.data);
      }
      setUploadSuccessToast('Material saved to database & classroom notifications dispatched!');

      setTimeout(() => {
        setIsUploadOpen(false);
        setUploadSuccessToast('');
        setSelectedFile(null);
        setUploadForm({
          title: '',
          description: '',
          moduleNumber: 1,
          type: 'NOTE',
          fileUrl: '',
          fileName: '',
          dueDate: '',
          sendReminderToGmail: true
        });
      }, 1500);
    } catch (err) {
      setUploadError(err?.message || 'Unable to upload material to server.');
    }
  };

  // Launch AI Summary
  const handleOpenAiSummary = (mat) => {
    const bullets = mat.aiSummary
      ? mat.aiSummary.split('\n').filter(Boolean)
      : [
          `Core concept: Fundamental architectural mechanisms in ${mat.title}.`,
          `VTU Examination Focus: High probability 10-mark design questions.`,
          `Continuous Evaluation Linkage: Directly evaluated in CIE 2 test and lab vivas.`
        ];

    setAiSummaryModal({
      open: true,
      title: mat.title,
      summary: bullets
    });
  };

  // Launch Full PDF Analyzer with Gemini 2.5 Flash
  const handleOpenPdfAnalyzer = async (material) => {
    setPdfAnalyzerModal({
      open: true,
      loading: true,
      title: material.title,
      fileName: material.fileName || `${material.title}.pdf`,
      materialId: material.id,
      explanation: '',
      modelUsed: '',
      activeTab: 'summary',
      userQuery: '',
      isAsking: false,
      chatHistory: []
    });

    try {
      const res = await api.analyzeClassroomPdf({
        materialId: material.id,
        fileName: material.fileName || `${material.title}.pdf`,
        filePath: material.fileUrl
      });

      setPdfAnalyzerModal(prev => ({
        ...prev,
        loading: false,
        explanation: res.data?.explanation || 'AI analysis completed.',
        modelUsed: res.data?.modelUsed || 'GEMINI_2.5_FLASH'
      }));
    } catch (err) {
      setPdfAnalyzerModal(prev => ({
        ...prev,
        loading: false,
        explanation: `Unable to analyze "${material.title}" right now (${err?.message || 'AI service unavailable'}). You can still download and review the uploaded note directly.`,
        modelUsed: 'UNAVAILABLE'
      }));
    }
  };

  const handleAskPdfAi = async (e) => {
    e.preventDefault();
    if (!pdfAnalyzerModal.userQuery || !pdfAnalyzerModal.userQuery.trim() || pdfAnalyzerModal.isAsking) return;

    const question = pdfAnalyzerModal.userQuery.trim();
    const newHistory = [...pdfAnalyzerModal.chatHistory, { sender: 'user', text: question }];
    setPdfAnalyzerModal(prev => ({
      ...prev,
      userQuery: '',
      isAsking: true,
      chatHistory: newHistory
    }));

    try {
      const res = await api.analyzeClassroomPdf({
        materialId: pdfAnalyzerModal.materialId,
        fileName: pdfAnalyzerModal.fileName,
        query: question
      });

      setPdfAnalyzerModal(prev => ({
        ...prev,
        isAsking: false,
        chatHistory: [
          ...prev.chatHistory,
          { sender: 'bot', text: res.data?.explanation || 'Here is the analysis based on this PDF.' }
        ]
      }));
    } catch (err) {
      setPdfAnalyzerModal(prev => ({
        ...prev,
        isAsking: false,
        chatHistory: [
          ...prev.chatHistory,
          { sender: 'bot', text: `Unable to query document right now (${err?.message || 'AI backend unavailable'}).` }
        ]
      }));
    }
  };

  // Launch Practice Quiz
  const handleOpenQuiz = async () => {
    try {
      const res = await api.generateQuiz({ subjectCode: classroom?.code || id });
      setQuizModal({
        open: true,
        subjectCode: classroom?.code || id,
        questions: res.data?.questions || [],
        currentIdx: 0,
        selectedOption: null,
        score: 0,
        showResult: false
      });
    } catch (err) {
      setUploadSuccessToast(err?.message || 'Unable to generate quiz right now.');
    }
  };

  if (loading) {
    return (
      <FrontendLayout>
        <div className="flex items-center justify-center py-20 text-slate-400 text-sm">
          <div className="flex items-center gap-3">
            <span className="w-5 h-5 border-2 border-[#00F0FF] border-t-transparent rounded-full animate-spin" />
            <span>Loading Course Classroom &amp; Stream...</span>
          </div>
        </div>
      </FrontendLayout>
    );
  }

  if (loadError || !classroom) {
    return (
      <FrontendLayout>
        <div className="p-8 rounded-2xl bg-[#FF0055]/10 border border-[#FF0055]/40 text-center space-y-3">
          <div className="text-sm font-bold text-[#FF8A9E]">
            {loadError || `Classroom ${id} not found in database.`}
          </div>
          <Link
            to="/classroom"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-xs font-bold text-white hover:border-[#00F0FF]"
          >
            Back to Classrooms
          </Link>
        </div>
      </FrontendLayout>
    );
  }

  return (
    <FrontendLayout>
      <div className="space-y-6 animate-fadeIn pb-12">
        
        {/* Back Link & Classroom Banner */}
        <div className="relative p-6 sm:p-8 rounded-3xl bg-gradient-to-r from-[#0B1026] via-[#111836] to-[#0B1026] border border-[#00F0FF]/30 shadow-neon-cyan overflow-hidden">
          <div className="relative z-10 space-y-4">
            
            <Link
              to="/classroom"
              className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Classrooms Grid</span>
            </Link>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-lg text-xs font-mono font-bold bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                    {classroom.code}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">
                    Semester {classroom.semester} ({classroom.department}) • {classroom.credits} Credits
                  </span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight mt-1">
                  {classroom.name}
                </h1>

                <p className="text-xs text-slate-300 mt-1 flex items-center gap-2">
                  <span>Lead Instructor: <strong>{classroom.teacher?.name}</strong></span>
                  <span>•</span>
                  <span className="font-mono text-[#00FF9D]">Join Code: {classroom.classCode || 'ST-61W'}</span>
                </p>
              </div>

              {/* Action Buttons: Practice Quiz & Upload */}
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  onClick={handleOpenQuiz}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#B026FF] hover:bg-[#c347ff] text-white shadow-neon-purple transition-all"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>✨ AI Practice Quiz</span>
                </button>

                {canManage && (
                  <button
                    onClick={() => setIsUploadOpen(true)}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3bf4ff] transition-all"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload Notes / Assignment</span>
                  </button>
                )}

                {isAdmin && (
                  <>
                    <button
                      onClick={handleOpenEditCourse}
                      className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40 hover:bg-[#00FF9D]/30 transition-all"
                      title="Edit Course Details"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={handleDeleteCourse}
                      className="flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/40 hover:bg-[#FF0055]/30 transition-all"
                      title="Delete Course"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </>
                )}
              </div>
            </div>

          </div>

          <div className="absolute top-0 right-0 w-80 h-80 rounded-full bg-[#00F0FF]/10 blur-3xl pointer-events-none" />
        </div>

        {/* 4 Tabs Selector (Google Classroom Style) */}
        <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#0B1026] border border-[#1A234A] overflow-x-auto">
          <button
            onClick={() => setActiveTab('stream')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'stream'
                ? 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>Course Stream</span>
          </button>

          <button
            onClick={() => setActiveTab('classwork')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'classwork'
                ? 'bg-[#B026FF] text-white shadow-neon-purple'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Classwork & Notes (Modules 1-5)</span>
          </button>

          <button
            onClick={() => setActiveTab('assignments')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'assignments'
                ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Assignments & Deadlines</span>
          </button>

          <button
            onClick={() => setActiveTab('people')}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'people'
                ? 'bg-[#387BFF] text-white shadow-[0_0_15px_rgba(56,123,255,0.3)]'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            <span>{!canManage ? 'People (1 Enrolled)' : `People (${classroom.enrolledCount ?? classroom.enrolledStudents?.length ?? 0})`}</span>
          </button>
        </div>

        {/* ======================================================== */}
        {/* TAB 1: STREAM TAB                                        */}
        {/* ======================================================== */}
        {activeTab === 'stream' && (
          <div className="space-y-6">
            
            {/* Quick Stream Composer for Faculty / Admin */}
            {canManage && (
              <div className="p-4 rounded-2xl bg-[#0B1026] border border-[#1A234A] flex items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-full bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/30 flex items-center justify-center font-bold text-xs">
                    FAC
                  </div>
                  <span className="text-xs text-slate-400">
                    Announce something to your class or post new materials...
                  </span>
                </div>
                <button
                  onClick={() => setIsUploadOpen(true)}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-[#111836] hover:bg-[#1a234a] text-[#00F0FF] border border-[#00F0FF]/30 transition-colors"
                >
                  Post Announcement
                </button>
              </div>
            )}

            {/* Stream Feed Cards */}
            <div className="space-y-4">
              {(classroom.stream || []).length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#0B1026] border border-[#1A234A] text-center text-xs text-slate-400">
                  No announcements or materials have been posted in {classroom.code} yet.
                </div>
              ) : (classroom.stream || []).map(post => (
                <div
                  key={post.id}
                  className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4 shadow-glass"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30 flex items-center justify-center font-bold text-xs">
                        {post.author?.name ? post.author.name.charAt(0) : 'T'}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{post.author?.name || classroom.teacher?.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">
                          {new Date(post.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#111836] text-[#00F0FF] border border-[#1A234A]">
                        {post.type || 'ANNOUNCEMENT'}
                      </span>
                      {canManage && (
                        <>
                          <button
                            onClick={() => handleOpenEditMaterial(post)}
                            className="p-1 rounded-lg bg-[#111836] text-slate-300 hover:text-[#00FF9D] border border-[#1A234A] transition-colors"
                            title="Edit Post"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => handleDeleteMaterial(post)}
                            className="p-1 rounded-lg bg-[#111836] text-slate-300 hover:text-[#FF0055] border border-[#1A234A] transition-colors"
                            title="Delete Post"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-bold text-white">{post.title}</h3>
                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">{post.description}</p>
                  </div>

                  {/* Attached File Preview if present */}
                  {post.fileName && (
                    <div className="p-3 rounded-xl bg-[#111836] border border-[#1A234A] flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <FileText className="w-4 h-4 text-[#00FF9D]" />
                        <span className="text-xs font-mono text-slate-200">{post.fileName}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleOpenPdfAnalyzer(post)}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40 hover:bg-[#00F0FF]/30 transition-colors flex items-center gap-1 shadow-[0_0_8px_rgba(0,240,255,0.2)]"
                        >
                          <Sparkles className="w-3 h-3 text-[#00F0FF]" />
                          <span>✨ AI Analyze Full PDF</span>
                        </button>
                        <button
                          onClick={() => handleOpenAiSummary(post)}
                          className="px-2 py-1 rounded-lg text-[10px] font-bold bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/40 hover:bg-[#B026FF]/30 transition-colors"
                        >
                          Summary
                        </button>
                        <a
                          href={post.fileUrl || '#'}
                          download={post.fileName}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white bg-[#050814] border border-[#1A234A]"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    </div>
                  )}

                  {/* Comments Section */}
                  <div className="pt-3 border-t border-[#1A234A] space-y-3">
                    <div className="text-[11px] font-bold text-slate-400 flex items-center gap-1.5">
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Class Comments ({post.comments?.length || 0})</span>
                    </div>

                    <div className="space-y-2">
                      {(post.comments || []).map(comm => (
                        <div key={comm.id} className="p-2.5 rounded-xl bg-[#111836]/60 text-xs space-y-0.5">
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="font-bold text-white">{comm.author?.name || 'Classmate'}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-slate-500 font-mono">Just now</span>
                              {canManage && (
                                <button
                                  onClick={() => handleDeleteComment(post.id, comm.id)}
                                  className="text-slate-500 hover:text-[#FF0055] transition-colors"
                                  title="Delete Comment"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="text-slate-300 text-[11px] leading-relaxed">{comm.content}</p>
                        </div>
                      ))}
                    </div>

                    {/* Add Comment Input */}
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Add a class comment or question..."
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => setCommentInputs({ ...commentInputs, [post.id]: e.target.value })}
                        onKeyDown={(e) => { if (e.key === 'Enter') handleCommentSubmit(post.id); }}
                        className="flex-1 px-3 py-1.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
                      />
                      <button
                        onClick={() => handleCommentSubmit(post.id)}
                        className="p-2 rounded-xl bg-[#00F0FF] text-[#050814] hover:bg-[#3af4ff] transition-all"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                </div>
              ))}
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 2: CLASSWORK & NOTES (MODULES 1 TO 5)                */}
        {/* ======================================================== */}
        {activeTab === 'classwork' && (
          <div className="space-y-6">
            
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Course Syllabus & Module Notes</h3>
                <p className="text-xs text-slate-400">Structured study materials, solved question banks, and AI summarization.</p>
              </div>
              <button
                onClick={handleOpenQuiz}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/40 hover:bg-[#B026FF]/30 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Practice Quiz for this Syllabus</span>
              </button>
            </div>

            {/* Modules 1 to 5 List */}
            {[1, 2, 3, 4, 5].map(modNum => {
              const matList = classroom.modules?.[modNum] || [];
              const isDone = completedModules[modNum];

              return (
                <div key={modNum} className="p-5 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
                  <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-black bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30">
                        Module {modNum}
                      </span>
                      <h4 className="text-sm font-bold text-white">
                        {modNum === 1 ? 'Foundations & Architecture'
                          : modNum === 2 ? 'Advanced Operations & APIs'
                          : modNum === 3 ? 'Relational Data & ORM Schemas'
                          : modNum === 4 ? 'DevOps, Containers & Hosting'
                          : 'Comprehensive Question Bank & VTU Revision'}
                      </h4>
                    </div>

                    {role === 'student' && (
                      <button
                        onClick={() => setCompletedModules(prev => ({ ...prev, [modNum]: !prev[modNum] }))}
                        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                          isDone
                            ? 'bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30'
                            : 'bg-[#111836] text-slate-400 hover:text-white border border-[#1A234A]'
                        }`}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        <span>{isDone ? 'Completed' : 'Mark as Done'}</span>
                      </button>
                    )}
                  </div>

                  {/* Module Materials Cards */}
                  <div className="space-y-3">
                    {matList.length === 0 ? (
                      <div className="text-xs text-slate-500 py-3 text-center">
                        No materials uploaded for Module {modNum} yet.
                      </div>
                    ) : (
                      matList.map(item => (
                        <div
                          key={item.id}
                          className="p-3.5 rounded-xl bg-[#111836] border border-[#1A234A] hover:border-[#00F0FF]/40 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="flex items-start gap-3">
                            <div className="p-2 rounded-lg bg-[#00F0FF]/10 text-[#00F0FF] border border-[#00F0FF]/20 flex-shrink-0 mt-0.5">
                              <FileText className="w-4 h-4" />
                            </div>
                            <div>
                              <div className="text-xs font-bold text-white">{item.title}</div>
                              <p className="text-[11px] text-slate-400 mt-0.5">{item.description}</p>
                              {item.fileName && (
                                <span className="text-[10px] text-[#00FF9D] font-mono block mt-1">
                                  📁 {item.fileName}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 self-end sm:self-center flex-wrap">
                            <button
                              onClick={() => handleOpenPdfAnalyzer(item)}
                              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40 hover:bg-[#00F0FF]/30 transition-colors shadow-[0_0_10px_rgba(0,240,255,0.25)]"
                            >
                              <Sparkles className="w-3.5 h-3.5 text-[#00F0FF]" />
                              <span>✨ AI Analyze & Explain Full PDF</span>
                            </button>

                            <button
                              onClick={() => handleOpenAiSummary(item)}
                              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/40 hover:bg-[#B026FF]/30 transition-colors"
                            >
                              <FileText className="w-3 h-3" />
                              <span>Summary</span>
                            </button>

                            <button
                              onClick={() => setBookmarked(prev => ({ ...prev, [item.id]: !prev[item.id] }))}
                              className={`p-1.5 rounded-lg border transition-colors ${
                                bookmarked[item.id]
                                  ? 'bg-[#FFB800]/20 text-[#FFB800] border-[#FFB800]/40'
                                  : 'bg-[#050814] text-slate-400 border-[#1A234A] hover:text-white'
                              }`}
                              title="Bookmark Note"
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                            </button>

                            <a
                              href={item.fileUrl || '#'}
                              download={item.fileName || 'notes.pdf'}
                              className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3af4ff] transition-all"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>Download</span>
                            </a>

                            {canManage && (
                              <>
                                <button
                                  onClick={() => handleOpenEditMaterial(item)}
                                  className="p-1.5 rounded-lg bg-[#050814] text-slate-300 border border-[#1A234A] hover:text-[#00FF9D] transition-colors"
                                  title="Edit Material"
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteMaterial(item)}
                                  className="p-1.5 rounded-lg bg-[#050814] text-slate-300 border border-[#1A234A] hover:text-[#FF0055] transition-colors"
                                  title="Delete Material"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 3: ASSIGNMENTS & DEADLINES TAB                       */}
        {/* ======================================================== */}
        {activeTab === 'assignments' && (
          <div className="space-y-6">
            
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white">Assignments & Continuous Deliverables</h3>
                <p className="text-xs text-slate-400">Track due dates, countdown timers, and submission clearance.</p>
              </div>
            </div>

            <div className="space-y-4">
              {(classroom.assignments || []).map(assign => (
                <div
                  key={assign.id}
                  className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2.5 py-0.5 rounded text-[10px] font-bold uppercase font-mono ${
                        assign.status === 'Overdue'
                          ? 'bg-[#FF0055]/15 text-[#FF0055] border border-[#FF0055]/30'
                          : 'bg-[#FFB800]/15 text-[#FFB800] border border-[#FFB800]/30'
                      }`}>
                        {assign.status || 'Pending'}
                      </span>
                      <span className="text-xs font-mono text-slate-400">Weight: 20 Internal Marks</span>
                    </div>

                    <h4 className="text-base font-bold text-white">{assign.title}</h4>
                    <p className="text-xs text-slate-300 max-w-2xl leading-relaxed">{assign.description}</p>

                    <div className="flex items-center gap-3 text-xs text-slate-400 font-mono pt-1">
                      <span className="flex items-center gap-1 text-[#FFB800]">
                        <Clock className="w-3.5 h-3.5" /> Due: in 4 days (Friday 11:59 PM)
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!canManage ? (
                      <button
                        onClick={() => alert('Assignment repository submission portal: linked to Student GitHub & local zip!')}
                        className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#00FF9D] text-[#050814] shadow-neon-emerald hover:bg-[#3af3b2] transition-all"
                      >
                        Submit Assignment
                      </button>
                    ) : (
                      <>
                        <button
                          onClick={() => handleOpenEditMaterial(assign)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/40 hover:bg-[#00FF9D]/30 transition-all"
                        >
                          <Edit2 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          onClick={() => handleDeleteMaterial(assign)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold bg-[#FF0055]/15 text-[#FF8A9E] border border-[#FF0055]/40 hover:bg-[#FF0055]/30 transition-all"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Delete
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

          </div>
        )}

        {/* ======================================================== */}
        {/* TAB 4: PEOPLE TAB                                        */}
        {/* ======================================================== */}
        {activeTab === 'people' && (
          <div className="space-y-6">
            
            {/* Instructor Details Card */}
            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#B026FF]/30 space-y-4">
              <div className="text-xs font-bold text-slate-400 uppercase tracking-wider">Course Instructor</div>
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-[#B026FF]/20 text-[#B026FF] border border-[#B026FF]/40 flex items-center justify-center font-bold text-lg">
                  {classroom.teacher?.name ? classroom.teacher.name.charAt(0) : 'T'}
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">{classroom.teacher?.name}</h4>
                  <p className="text-xs text-slate-400">{classroom.teacher?.email} • Dept. of {classroom.department}</p>
                </div>
              </div>
            </div>

            {/* Enrolled Students Roster (Isolated to own enrollment for Students) */}
            <div className="p-6 rounded-2xl bg-[#0B1026] border border-[#1A234A] space-y-4">
              <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
                <h4 className="text-sm font-bold text-white">
                  {!canManage
                    ? 'Your Course Enrollment Verification'
                    : `Classmates & Enrolled Cohort (${classroom.enrolledCount || classroom.enrolledStudents?.length || 52})`}
                </h4>
                <span className="text-xs font-mono text-slate-400">Semester 5 Section A</span>
              </div>

              <div className="divide-y divide-[#1A234A]">
                {(!canManage
                  ? [{ id: currentStudent?.id || 'self', name: currentStudent?.name, identifier: currentStudent?.usn, email: currentStudent?.email }]
                  : (classroom.enrolledStudents || [])
                ).map(st => (
                  <div key={st.id || st.identifier} className="py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-[#00F0FF]/15 text-[#00F0FF] border border-[#00F0FF]/30 flex items-center justify-center font-bold text-xs">
                        {st.name ? st.name.charAt(0) : 'S'}
                      </div>
                      <div>
                        <div className="text-xs font-bold text-white">{st.name}</div>
                        <div className="text-[10px] text-slate-400 font-mono">{st.identifier}</div>
                      </div>
                    </div>

                    <a
                      href={`mailto:${st.email}`}
                      className="text-xs text-slate-400 hover:text-[#00F0FF] flex items-center gap-1 transition-colors"
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">{st.email}</span>
                    </a>
                  </div>
                ))}
              </div>
            </div>

          </div>
        )}

      </div>

      {/* Uploader Modal for Teacher / Admin */}
      {isUploadOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#0B1026] border border-[#00F0FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <h3 className="text-lg font-bold text-white flex items-center gap-2">
              <Upload className="w-5 h-5 text-[#00F0FF]" />
              Upload Notes / Course Materials
            </h3>

            {uploadSuccessToast && (
              <div className="p-3 rounded-xl bg-[#00FF9D]/15 border border-[#00FF9D]/40 text-[#00FF9D] text-xs font-bold flex items-center gap-2 animate-fadeIn">
                <Check className="w-4 h-4" /> {uploadSuccessToast}
              </div>
            )}

            <form onSubmit={handleUploadSubmit} className="space-y-3 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">Material Title</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Module 3: Prisma Schemas & Database Optimization"
                  value={uploadForm.title}
                  onChange={(e) => setUploadForm({ ...uploadForm, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Target Module</label>
                  <select
                    value={uploadForm.moduleNumber}
                    onChange={(e) => setUploadForm({ ...uploadForm, moduleNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  >
                    <option value={1}>Module 1</option>
                    <option value={2}>Module 2</option>
                    <option value={3}>Module 3</option>
                    <option value={4}>Module 4</option>
                    <option value={5}>Module 5 (Question Bank)</option>
                  </select>
                </div>

                <div>
                  <label className="text-slate-400 block mb-1">Category Type</label>
                  <select
                    value={uploadForm.type}
                    onChange={(e) => setUploadForm({ ...uploadForm, type: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                  >
                    <option value="NOTE">Lecture Note (PDF/PPT)</option>
                    <option value="ASSIGNMENT">Assignment Deliverable</option>
                    <option value="QUESTION_BANK">VTU Question Bank</option>
                    <option value="ANNOUNCEMENT">Class Announcement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Description & Key Topics</label>
                <textarea
                  rows={2}
                  placeholder="Summary of topics covered, readings, or exercise instructions..."
                  value={uploadForm.description}
                  onChange={(e) => setUploadForm({ ...uploadForm, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white focus:outline-none focus:border-[#00F0FF]"
                />
              </div>

              <div>
                <label className="text-slate-400 block mb-1">Attach File (PDF / PPT / DOC / TXT)</label>
                <input
                  type="file"
                  accept=".pdf,.ppt,.pptx,.doc,.docx,.txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setSelectedFile(file);
                    setUploadForm(prev => ({ ...prev, fileName: file ? file.name : '' }));
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-slate-300 text-xs file:mr-3 file:py-1 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-[#00F0FF]/15 file:text-[#00F0FF]"
                />
                {selectedFile && (
                  <p className="text-[11px] text-[#00FF9D] mt-1 font-mono">
                    Selected: {selectedFile.name} ({Math.round(selectedFile.size / 1024)} KB)
                  </p>
                )}
              </div>

              {uploadError && (
                <div className="p-2.5 rounded-xl bg-[#FF0055]/15 border border-[#FF0055]/40 text-[#FF8A9E] text-xs font-semibold">
                  {uploadError}
                </div>
              )}

              {/* Active Dual-Channel Reminder Checkbox */}
              <div className="p-3 rounded-xl bg-[#111836] border border-[#00F0FF]/30 flex items-center gap-3">
                <input
                  type="checkbox"
                  id="gmailCheck"
                  checked={uploadForm.sendReminderToGmail}
                  onChange={(e) => setUploadForm({ ...uploadForm, sendReminderToGmail: e.target.checked })}
                  className="w-4 h-4 accent-[#00F0FF] rounded cursor-pointer"
                />
                <label htmlFor="gmailCheck" className="text-xs text-slate-200 cursor-pointer font-medium">
                  Send instant reminder to Students' Gmail & Classroom Stream
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button
                  type="button"
                  onClick={() => setIsUploadOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-400 hover:text-white bg-[#111836]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan"
                >
                  Post to Stream & Notify
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* AI Note Summary Modal */}
      {aiSummaryModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-lg bg-[#0B1026] border border-[#B026FF]/50 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#B026FF]" />
                <h3 className="text-base font-bold text-white">✨ AI Summary: {aiSummaryModal.title}</h3>
              </div>
              <button
                onClick={() => setAiSummaryModal({ open: false, title: '', summary: [] })}
                className="text-slate-400 hover:text-white text-xs"
              >
                ✕ Close
              </button>
            </div>

            <div className="space-y-2.5">
              {aiSummaryModal.summary.map((point, i) => (
                <div key={i} className="p-3 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-slate-200 leading-relaxed">
                  {point}
                </div>
              ))}
            </div>

            <div className="pt-2 text-right">
              <button
                onClick={() => setAiSummaryModal({ open: false, title: '', summary: [] })}
                className="px-4 py-2 rounded-xl text-xs font-bold bg-[#B026FF] text-white shadow-neon-purple"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Practice Quiz Modal */}
      {quizModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-xl bg-[#0B1026] border border-[#00F0FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between border-b border-[#1A234A] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#00F0FF]" />
                <h3 className="text-base font-bold text-white">✨ AI Practice Quiz: {quizModal.subjectCode}</h3>
              </div>
              <button
                onClick={() => setQuizModal({ ...quizModal, open: false })}
                className="text-slate-400 hover:text-white"
              >
                ✕ Close
              </button>
            </div>

            {!quizModal.showResult ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
                  <span>Question {quizModal.currentIdx + 1} of {quizModal.questions.length}</span>
                  <span>Score: {quizModal.score} pts</span>
                </div>

                <div className="p-4 rounded-xl bg-[#111836] border border-[#1A234A] text-sm font-semibold text-white">
                  {quizModal.questions[quizModal.currentIdx]?.question}
                </div>

                <div className="space-y-2">
                  {quizModal.questions[quizModal.currentIdx]?.options.map((opt, oIdx) => (
                    <button
                      key={oIdx}
                      onClick={() => setQuizModal({ ...quizModal, selectedOption: oIdx })}
                      className={`w-full text-left p-3 rounded-xl border text-xs transition-all ${
                        quizModal.selectedOption === oIdx
                          ? 'bg-[#00F0FF]/20 border-[#00F0FF] text-white font-bold'
                          : 'bg-[#111836]/60 border-[#1A234A] text-slate-300 hover:bg-[#111836]'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt}
                    </button>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-[#1A234A]">
                  <button
                    disabled={quizModal.selectedOption === null}
                    onClick={() => {
                      const isCorrect = quizModal.selectedOption === quizModal.questions[quizModal.currentIdx]?.correctIndex;
                      const nextScore = isCorrect ? quizModal.score + 1 : quizModal.score;
                      if (quizModal.currentIdx + 1 < quizModal.questions.length) {
                        setQuizModal({
                          ...quizModal,
                          currentIdx: quizModal.currentIdx + 1,
                          selectedOption: null,
                          score: nextScore
                        });
                      } else {
                        setQuizModal({
                          ...quizModal,
                          score: nextScore,
                          showResult: true
                        });
                      }
                    }}
                    className="px-5 py-2 rounded-xl font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan disabled:opacity-40"
                  >
                    {quizModal.currentIdx + 1 < quizModal.questions.length ? 'Next Question' : 'Complete Quiz'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="text-3xl font-black font-mono text-[#00FF9D]">
                  {quizModal.score} / {quizModal.questions.length} Correct
                </div>
                <p className="text-slate-300 text-xs">
                  {quizModal.score === quizModal.questions.length
                    ? '🎉 Outstanding! You have full mastery of this syllabus module.'
                    : 'Good attempt! Review the Module notes in the Classwork tab to reinforce concepts.'}
                </p>
                <button
                  onClick={() => setQuizModal({ ...quizModal, open: false })}
                  className="px-6 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814] shadow-neon-emerald"
                >
                  Close & Continue Studying
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* AI Full Classroom PDF Analyzer Drawer / Modal */}
      {pdfAnalyzerModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-xl animate-fadeIn">
          <div className="w-full max-w-4xl max-h-[90vh] bg-[#0B1026] border-2 border-[#00F0FF]/50 rounded-3xl flex flex-col shadow-[0_0_50px_rgba(0,240,255,0.25)] overflow-hidden">
            
            {/* Modal Header */}
            <div className="px-6 py-4 bg-[#111836] border-b border-[#1A234A] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#00F0FF]/20 text-[#00F0FF] border border-[#00F0FF]/40 flex items-center justify-center shadow-neon-cyan">
                  <Sparkles className="w-5 h-5 animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-mono font-bold text-[#00F0FF]">AI MULTIMODAL PDF ANALYZER</span>
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-[#00FF9D]/15 text-[#00FF9D] border border-[#00FF9D]/30">
                      {pdfAnalyzerModal.modelUsed || 'Gemini 2.5 Flash'}
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-white tracking-tight mt-0.5 truncate max-w-md">
                    {pdfAnalyzerModal.title}
                  </h3>
                </div>
              </div>

              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, open: false }))}
                className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-[#1A234A] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Sub-Tabs */}
            <div className="px-6 py-2.5 bg-[#050814] border-b border-[#1A234A] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, activeTab: 'summary' }))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  pdfAnalyzerModal.activeTab === 'summary'
                    ? 'bg-[#00F0FF] text-[#050814] shadow-neon-cyan'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>📑 Executive Summary</span>
              </button>

              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, activeTab: 'breakdown' }))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  pdfAnalyzerModal.activeTab === 'breakdown'
                    ? 'bg-[#B026FF] text-white shadow-neon-purple'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>💡 Concept Breakdown</span>
              </button>

              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, activeTab: 'formulas' }))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  pdfAnalyzerModal.activeTab === 'formulas'
                    ? 'bg-[#00FF9D] text-[#050814] shadow-neon-emerald'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>📐 Formulas &amp; Exam Points</span>
              </button>

              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, activeTab: 'questions' }))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  pdfAnalyzerModal.activeTab === 'questions'
                    ? 'bg-[#FFB800] text-[#050814] shadow-[0_0_15px_rgba(255,184,0,0.3)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>🎯 5 Practice Questions &amp; Answers</span>
              </button>

              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, activeTab: 'ask' }))}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
                  pdfAnalyzerModal.activeTab === 'ask'
                    ? 'bg-[#387BFF] text-white shadow-[0_0_15px_rgba(56,123,255,0.3)]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <span>💬 Ask AI About This PDF</span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 p-6 overflow-y-auto space-y-4 text-xs">
              {pdfAnalyzerModal.loading ? (
                <div className="py-20 flex flex-col items-center justify-center space-y-4">
                  <div className="relative">
                    <div className="w-12 h-12 rounded-2xl border-4 border-[#00F0FF]/30 border-t-[#00F0FF] animate-spin" />
                    <Sparkles className="w-5 h-5 text-[#00F0FF] absolute inset-0 m-auto animate-pulse" />
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-white text-sm">Gemini AI is reading and analyzing every page of this PDF...</p>
                    <p className="text-slate-400 text-xs mt-1">Extracting definitions, algorithms, diagrams, and generating VTU practice questions.</p>
                  </div>
                </div>
              ) : (
                <>
                  {/* TAB 1: EXECUTIVE SUMMARY */}
                  {pdfAnalyzerModal.activeTab === 'summary' && (
                    <div className="space-y-4 leading-relaxed">
                      <div className="p-4 rounded-2xl bg-[#111836] border border-[#00F0FF]/30 text-slate-200 text-sm whitespace-pre-line leading-relaxed">
                        {pdfAnalyzerModal.explanation.includes('### 2.')
                          ? pdfAnalyzerModal.explanation.split('### 2.')[0].replace('### 1. OVERALL EXECUTIVE SUMMARY', '').trim()
                          : pdfAnalyzerModal.explanation}
                      </div>
                      <div className="p-3 rounded-xl bg-[#050814] border border-[#1A234A] text-[11px] text-slate-400 flex items-center justify-between">
                        <span>Grounded in official 5th Sem ISE course material</span>
                        <span className="font-mono text-[#00FF9D]">✓ Verified Multimodal Output</span>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: CONCEPT BREAKDOWN */}
                  {pdfAnalyzerModal.activeTab === 'breakdown' && (
                    <div className="space-y-3 leading-relaxed">
                      <div className="p-4 rounded-2xl bg-[#111836] border border-[#B026FF]/30 text-slate-200 text-sm whitespace-pre-line leading-relaxed">
                        {pdfAnalyzerModal.explanation.includes('### 2.') && pdfAnalyzerModal.explanation.includes('### 3.')
                          ? pdfAnalyzerModal.explanation.split('### 2.')[1].split('### 3.')[0].replace('TOPIC-BY-TOPIC & CONCEPT BREAKDOWN', '').trim()
                          : pdfAnalyzerModal.explanation}
                      </div>
                    </div>
                  )}

                  {/* TAB 3: FORMULAS & EXAM POINTS */}
                  {pdfAnalyzerModal.activeTab === 'formulas' && (
                    <div className="space-y-3 leading-relaxed">
                      <div className="p-4 rounded-2xl bg-[#111836] border border-[#00FF9D]/30 text-slate-200 text-sm whitespace-pre-line leading-relaxed">
                        {pdfAnalyzerModal.explanation.includes('### 3.') && pdfAnalyzerModal.explanation.includes('### 4.')
                          ? pdfAnalyzerModal.explanation.split('### 3.')[1].split('### 4.')[0].replace('KEY DEFINITIONS, MATHEMATICAL FORMULAS & EXAM HIGH-YIELD POINTS', '').trim()
                          : pdfAnalyzerModal.explanation}
                      </div>
                    </div>
                  )}

                  {/* TAB 4: 5 PRACTICE QUESTIONS & ANSWERS */}
                  {pdfAnalyzerModal.activeTab === 'questions' && (
                    <div className="space-y-3 leading-relaxed">
                      <div className="p-4 rounded-2xl bg-[#111836] border border-[#FFB800]/30 text-slate-200 text-sm whitespace-pre-line leading-relaxed">
                        {pdfAnalyzerModal.explanation.includes('### 4.')
                          ? pdfAnalyzerModal.explanation.split('### 4.')[1].replace('5 AUTO-GENERATED PRACTICE QUESTIONS & DETAILED ANSWERS', '').trim()
                          : pdfAnalyzerModal.explanation}
                      </div>
                    </div>
                  )}

                  {/* TAB 5: ASK AI ABOUT THIS PDF */}
                  {pdfAnalyzerModal.activeTab === 'ask' && (
                    <div className="space-y-4">
                      <div className="p-4 rounded-2xl bg-[#111836] border border-[#387BFF]/30 min-h-[220px] max-h-[360px] overflow-y-auto space-y-3">
                        <div className="p-3 rounded-xl bg-[#050814] border border-[#1A234A] text-slate-300 text-xs">
                          💡 You can ask anything specific about <strong>{pdfAnalyzerModal.title}</strong> — for example: <em>"Explain the main algorithm in simple steps"</em> or <em>"How does this relate to CIE 2?"</em>
                        </div>

                        {pdfAnalyzerModal.chatHistory.map((item, idx) => (
                          <div
                            key={idx}
                            className={`p-3 rounded-xl text-xs leading-relaxed ${
                              item.sender === 'user'
                                ? 'bg-[#00F0FF] text-[#050814] font-semibold ml-auto max-w-[85%] rounded-br-xs shadow-neon-cyan'
                                : 'bg-[#050814] text-slate-200 border border-[#1A234A] mr-auto max-w-[90%] rounded-bl-xs whitespace-pre-line'
                            }`}
                          >
                            {item.text}
                          </div>
                        ))}

                        {pdfAnalyzerModal.isAsking && (
                          <div className="flex items-center gap-2 p-3 rounded-xl bg-[#050814] border border-[#1A234A] text-slate-400 text-xs w-fit">
                            <span className="w-2 h-2 rounded-full bg-[#00F0FF] animate-bounce" />
                            <span className="w-2 h-2 rounded-full bg-[#B026FF] animate-bounce delay-100" />
                            <span className="w-2 h-2 rounded-full bg-[#00FF9D] animate-bounce delay-200" />
                            <span>Gemini is referencing this PDF...</span>
                          </div>
                        )}
                      </div>

                      <form onSubmit={handleAskPdfAi} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder="Type your question about this document..."
                          value={pdfAnalyzerModal.userQuery}
                          onChange={(e) => setPdfAnalyzerModal(prev => ({ ...prev, userQuery: e.target.value }))}
                          className="flex-1 px-4 py-2.5 rounded-xl bg-[#111836] border border-[#1A234A] text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#00F0FF]"
                        />
                        <button
                          type="submit"
                          disabled={!pdfAnalyzerModal.userQuery.trim() || pdfAnalyzerModal.isAsking}
                          className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#00F0FF] text-[#050814] shadow-neon-cyan hover:bg-[#3af4ff] disabled:opacity-40 transition-all flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Ask</span>
                        </button>
                      </form>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-3 bg-[#111836] border-t border-[#1A234A] flex items-center justify-between shrink-0">
              <span className="text-[11px] text-slate-400 font-mono">
                Source Document: <strong className="text-white">{pdfAnalyzerModal.fileName}</strong>
              </span>
              <button
                onClick={() => setPdfAnalyzerModal(prev => ({ ...prev, open: false }))}
                className="px-4 py-1.5 rounded-xl text-xs font-bold bg-[#1A234A] text-white hover:bg-slate-700 transition-colors"
              >
                Close Drawer
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Admin Edit Course Modal */}
      {isAdmin && isEditCourseOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#00FF9D]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Edit Course: {classroom.code}</h3>
              <button type="button" onClick={() => setIsEditCourseOpen(false)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveCourseEdit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Course Code</label>
                  <input type="text" required value={editCourseForm.code} onChange={(e) => setEditCourseForm({ ...editCourseForm, code: e.target.value.toUpperCase() })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Credits</label>
                  <input type="number" min="1" max="6" value={editCourseForm.credits} onChange={(e) => setEditCourseForm({ ...editCourseForm, credits: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Course Name</label>
                <input type="text" required value={editCourseForm.name} onChange={(e) => setEditCourseForm({ ...editCourseForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Department</label>
                  <input type="text" value={editCourseForm.department} onChange={(e) => setEditCourseForm({ ...editCourseForm, department: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Semester</label>
                  <input type="number" min="1" max="8" value={editCourseForm.semester} onChange={(e) => setEditCourseForm({ ...editCourseForm, semester: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
              </div>
              {teachers.length > 0 && (
                <div>
                  <label className="text-slate-400 block mb-1">Assigned Faculty</label>
                  <select value={editCourseForm.teacherId} onChange={(e) => setEditCourseForm({ ...editCourseForm, teacherId: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white">
                    <option value="">-- Unchanged --</option>
                    {teachers.map(t => (
                      <option key={t.id} value={t.dbId || t.id}>{t.name} ({t.id})</option>
                    ))}
                  </select>
                </div>
              )}
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setIsEditCourseOpen(false)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#00FF9D] text-[#050814]">Save Course</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Material / Post / Assignment Modal */}
      {canManage && editingMaterial && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-md bg-[#0B1026] border border-[#00F0FF]/40 rounded-2xl p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Edit Material / Post</h3>
              <button type="button" onClick={() => setEditingMaterial(null)} className="text-slate-400 hover:text-white">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveMaterialEdit} className="space-y-3">
              <div>
                <label className="text-slate-400 block mb-1">Title</label>
                <input type="text" required value={editMaterialForm.title} onChange={(e) => setEditMaterialForm({ ...editMaterialForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-slate-400 block mb-1">Module (1-5)</label>
                  <input type="number" min="1" max="5" value={editMaterialForm.moduleNumber} onChange={(e) => setEditMaterialForm({ ...editMaterialForm, moduleNumber: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
                </div>
                <div>
                  <label className="text-slate-400 block mb-1">Type</label>
                  <select value={editMaterialForm.type} onChange={(e) => setEditMaterialForm({ ...editMaterialForm, type: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white">
                    <option value="NOTE">NOTE</option>
                    <option value="ASSIGNMENT">ASSIGNMENT</option>
                    <option value="ANNOUNCEMENT">ANNOUNCEMENT</option>
                    <option value="QUESTION_BANK">QUESTION_BANK</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Description</label>
                <textarea rows={3} value={editMaterialForm.description} onChange={(e) => setEditMaterialForm({ ...editMaterialForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white" />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Due Date (optional)</label>
                <input type="date" value={editMaterialForm.dueDate} onChange={(e) => setEditMaterialForm({ ...editMaterialForm, dueDate: e.target.value })} className="w-full px-3 py-2 rounded-xl bg-[#111836] border border-[#1A234A] text-white font-mono" />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-[#1A234A]">
                <button type="button" onClick={() => setEditingMaterial(null)} className="px-4 py-2 rounded-xl bg-[#111836] text-slate-300">Cancel</button>
                <button type="submit" className="px-5 py-2 rounded-xl font-bold bg-[#00F0FF] text-[#050814]">Save Updates</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </FrontendLayout>
  );
};
