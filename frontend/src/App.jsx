import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from "framer-motion";
import { 
  FileText, Check, Lock, Globe, Cloud, 
  BarChart2, Download, UserPlus, Search, Upload, LogOut, 
  UserX, Activity, Pill, Bone, ClipboardList, Loader2, Settings,
  Sun, Moon, Sparkles, ArrowRight, CheckCircle2
} from "lucide-react";
import axios from 'axios';

// --- CONFIGURATION ---
const BASE_URL = "https://flaky-kristina-jswlom-0318b7fa.koyeb.app";

//++++++++++++++ Shared UI Components ++++++++++++++

const LogoutButton = () => {
    const navigate = useNavigate();
    const handleLogout = () => {
        localStorage.removeItem('userInfo');
        navigate('/');
        window.location.reload();
    };
    return (
        <button onClick={handleLogout} className="bg-red-500 text-white font-semibold px-4 py-2 rounded-lg shadow hover:bg-red-600 transition-all flex items-center">
            <LogOut className="w-4 h-4 mr-2" />
            Logout
        </button>
    );
};

// 1. Transaction Stepper Component (Visual Feedback)
const TransactionStepper = ({ steps, currentStep, isOpen }) => {
    return (
        <AnimatePresence>
            {isOpen && (
                <motion.div 
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center p-4"
                >
                    <motion.div 
                        initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
                        className="bg-white rounded-2xl shadow-2xl p-8 max-w-sm w-full text-center"
                    >
                        <div className="mb-6 flex justify-center">
                            <div className="p-4 bg-teal-50 rounded-full text-teal-500">
                                <Loader2 className="w-12 h-12 animate-spin" />
                            </div>
                        </div>
                        <h3 className="text-xl font-bold text-gray-800 mb-2">Processing on Blockchain</h3>
                        <p className="text-gray-500 text-sm mb-6">Sepolia nodes are validating your transaction. This usually takes 15-30 seconds.</p>
                        
                        <div className="space-y-4">
                            {steps.map((step, idx) => (
                                <div key={idx} className="flex items-center text-left">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center mr-3 transition-colors ${
                                        idx < currentStep ? 'bg-green-500 text-white' : 
                                        idx === currentStep ? 'bg-teal-500 text-white ring-4 ring-teal-100' : 'bg-gray-100 text-gray-400'
                                    }`}>
                                        {idx < currentStep ? <Check className="w-4 h-4" /> : idx + 1}
                                    </div>
                                    <span className={`font-medium ${idx === currentStep ? 'text-gray-800' : 'text-gray-400'}`}>
                                        {step}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

// 3. Record Management UI (Card design with icons)
const RecordCard = ({ record }) => {
    const getIcon = (type) => {
        const t = (type || '').toLowerCase();
        if (t.includes('pill') || t.includes('medication') || t.includes('prescription')) return <Pill className="w-6 h-6 text-orange-500" />;
        if (t.includes('x-ray') || t.includes('bone') || t.includes('scan')) return <Bone className="w-6 h-6 text-blue-500" />;
        if (t.includes('heart') || t.includes('ecg') || t.includes('blood')) return <Activity className="w-6 h-6 text-rose-500" />;
        return <ClipboardList className="w-6 h-6 text-teal-500" />;
    };

    return (
        <motion.div 
            whileHover={{ y: -4 }}
            className="bg-white border border-gray-100 p-5 rounded-xl shadow-sm hover:shadow-md transition-all flex items-start gap-4"
        >
            <div className="p-3 bg-gray-50 rounded-lg">
                {getIcon(record.fileType)}
            </div>
            <div className="flex-1 min-w-0 text-left">
                <h4 className="font-bold text-gray-800 truncate">{record.fileType}</h4>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span className="flex items-center"><UserPlus className="w-3 h-3 mr-1" /> {record.uploaderId}</span>
                    <span className="flex items-center"><BarChart2 className="w-3 h-3 mr-1" /> {record.timestamp}</span>
                </div>
            </div>
            <a 
                href={`https://gateway.pinata.cloud/ipfs/${record.cid}`} 
                target="_blank" rel="noopener noreferrer"
                className="p-2 bg-teal-50 text-teal-600 rounded-lg hover:bg-teal-600 hover:text-white transition-colors"
            >
                <Download className="w-5 h-5" />
            </a>
        </motion.div>
    );
};

// 6. Empty States
const EmptyState = ({ title, description }) => (
    <div className="text-center py-12 px-6 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
        <div className="bg-white w-16 h-16 rounded-xl shadow-sm flex items-center justify-center mx-auto mb-4 border border-gray-100">
            <FileText className="w-8 h-8 text-gray-300" />
        </div>
        <h3 className="text-lg font-bold text-gray-700">{title}</h3>
        <p className="text-gray-500 text-sm max-w-xs mx-auto mt-2">{description}</p>
    </div>
);

//--- Auth Modal Component ---
const AuthModal = ({ closeModal, darkMode }) => {
    const navigate = useNavigate();
    const [isRegister, setIsRegister] = useState(true);
    const [regRole, setRegRole] = useState('patient');
    const [regName, setRegName] = useState('');
    const [regPassword, setRegPassword] = useState('');
    const [loginRole, setLoginRole] = useState('patient');
    const [loginId, setLoginId] = useState('');
    const [loginPassword, setLoginPassword] = useState('');
    const [message, setMessage] = useState('');

    const handleRegister = async (e) => {
        e.preventDefault();
        setMessage('Registering...');
        try {
            const response = await axios.post(`${BASE_URL}/api/register/${regRole}`, { name: regName, password: regPassword });
            const newId = response.data.patientId || response.data.doctorId || response.data.diagnosticId;
            setMessage(`Registration Successful! Your new ID is: ${newId}. Please save it.`);
        } catch (error) {
            setMessage(`Registration failed: ${error.response?.data?.message || 'Server error.'}`);
        }
    };

    const handleLogin = async (e) => {
        e.preventDefault();
        setMessage('Logging in...');
        try {
            let idPayload = {};
            if (loginRole === 'patient') {
                idPayload = { patientId: loginId };
            } else if (loginRole === 'doctor') {
                idPayload = { doctorId: loginId };
            } else {
                idPayload = { diagnosticId: loginId };
            }

            const response = await axios.post(`${BASE_URL}/api/login/${loginRole}`, {
                ...idPayload,
                password: loginPassword,
            });

            const { user } = response.data;
            localStorage.setItem('userInfo', JSON.stringify(user));
            navigate(`/${user.role}`);

        } catch (error) {
            setMessage(`Login failed: Invalid credentials.`);
        }
    };

    const modalBg = darkMode ? 'bg-[#1c1c1c] text-zinc-100 border border-zinc-800' : 'bg-white text-[#18181b] border border-slate-200';
    const labelColor = darkMode ? 'text-zinc-300' : 'text-slate-700';
    const inputBg = darkMode ? 'bg-zinc-900 border-zinc-700 text-zinc-100 placeholder:text-zinc-500' : 'bg-slate-50 border-slate-200 text-[#18181b]';
    const activeTab = darkMode ? 'text-[#2dd4bf]' : 'text-[#0e7c7b]';
    const btnClass = darkMode ? 'bg-[#2dd4bf] text-zinc-950 hover:bg-teal-300' : 'bg-[#0e7c7b] text-white hover:bg-[#0a5f5e]';

    return (
        <motion.div
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex justify-center items-center p-4"
            onClick={closeModal}
        >
            <motion.div
                initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.92, y: 20 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className={`${modalBg} rounded-2xl shadow-2xl p-8 w-full max-w-md`}
                onClick={e => e.stopPropagation()}
            >
                <div className={`flex border-b pb-4 mb-6 text-center ${darkMode ? 'border-zinc-800' : 'border-slate-200'}`}>
                    <button onClick={() => setIsRegister(true)} className={`flex-1 text-lg font-semibold transition-colors ${isRegister ? activeTab : darkMode ? 'text-zinc-400' : 'text-slate-500'}`}>Register</button>
                    <button onClick={() => setIsRegister(false)} className={`flex-1 text-lg font-semibold transition-colors ${!isRegister ? activeTab : darkMode ? 'text-zinc-400' : 'text-slate-500'}`}>Login</button>
                </div>
                {isRegister ? (
                    <form onSubmit={handleRegister} className="space-y-4">
                        <div><label className={`block font-medium mb-2 ${labelColor}`}>I am a...</label><select value={regRole} onChange={(e) => setRegRole(e.target.value)} className={`w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] ${inputBg}`}><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="diagnostic">Diagnostic Center</option></select></div>
                        <div><label className={`block font-medium mb-2 ${labelColor}`}>Full Name</label><input type="text" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="e.g., John Doe" className={`w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] ${inputBg}`} required /></div>
                        <div><label className={`block font-medium mb-2 ${labelColor}`}>Password</label><input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Enter a secure password" className={`w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] ${inputBg}`} required /></div>
                        <button type="submit" className={`w-full font-bold py-3 px-4 rounded-lg transition-all ${btnClass}`}>Register</button>
                    </form>
                ) : (
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div><label className={`block font-medium mb-2 ${labelColor}`}>Login as a...</label><select value={loginRole} onChange={(e) => setLoginRole(e.target.value)} className={`w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] ${inputBg}`}><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="diagnostic">Diagnostic Center</option></select></div>
                        <div><label className={`block font-medium mb-2 ${labelColor}`}>Your Unique ID</label><input type="text" value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="e.g., PATIENT-1001" className={`w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] ${inputBg}`} required /></div>
                        <div><label className={`block font-medium mb-2 ${labelColor}`}>Password</label><input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Enter your password" className={`w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] ${inputBg}`} required /></div>
                        <button type="submit" className={`w-full font-bold py-3 px-4 rounded-lg transition-all ${btnClass}`}>Login</button>
                    </form>
                )}
                {message && <p className={`mt-4 text-center text-sm p-3 rounded-lg ${darkMode ? 'bg-zinc-800 text-zinc-200' : 'text-slate-600 bg-slate-100'}`}>{message}</p>}
            </motion.div>
        </motion.div>
    );
};

//--- Upgraded Animated Landing Page (No Icon, Updated Navbar, Neutral Gray Dark Mode) ---
function LandingPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [darkMode, setDarkMode] = useState(() => {
        const saved = localStorage.getItem('hc-theme');
        return saved ? saved === 'dark' : false;
    });

    useEffect(() => {
        localStorage.setItem('hc-theme', darkMode ? 'dark' : 'light');
    }, [darkMode]);

    const featureCardsData = [ 
        { id: 1, title: "Secure & Encrypted", description: "Your health data is protected with state-of-the-art encryption methods.", icon: Lock, color: "from-teal-600 to-teal-700" }, 
        { id: 2, title: "Decentralized Control", description: "You have full ownership and control over who accesses your records.", icon: Globe, color: "from-teal-500 to-emerald-600" }, 
        { id: 3, title: "Seamless Integration", description: "Easily integrate and share data with multiple healthcare providers.", icon: Cloud, color: "from-cyan-600 to-teal-700" }, 
        { id: 4, title: "Transparent History", description: "A tamper-proof ledger ensures full transparency of all record changes.", icon: BarChart2, color: "from-teal-700 to-zinc-800" } 
    ];

    const accentText = darkMode ? 'text-[#2dd4bf]' : 'text-[#0e7c7b]';
    const primaryText = darkMode ? 'text-zinc-100' : 'text-[#18181b]';
    const pageBg = darkMode ? 'bg-[#141414] text-zinc-100' : 'bg-[#fbfcfc] text-[#18181b]';
    const navBg = darkMode
        ? 'bg-[#1f1f1f]/90 border-b border-zinc-800'
        : 'bg-[#f0f7f7]/90 border-b border-teal-200/70';
    const mutedText = darkMode ? 'text-zinc-400' : 'text-slate-600';
    const cardBg = darkMode
        ? 'bg-[#1c1c1c] border-zinc-800 hover:border-teal-400/50'
        : 'bg-white border-slate-200/80 hover:border-[#0e7c7b]/40 shadow-sm';
    const pillBg = darkMode
        ? 'border-teal-400/30 bg-teal-400/10 text-teal-300'
        : 'border-[#0e7c7b]/20 bg-[#0e7c7b]/5 text-[#0e7c7b]';
    const primaryBtn = darkMode
        ? 'bg-[#2dd4bf] text-zinc-950 hover:bg-teal-300'
        : 'bg-[#0e7c7b] text-white hover:bg-[#0a5f5e]';

    return (
        <div
            className={`relative min-h-screen flex flex-col overflow-x-hidden transition-colors duration-300 ${pageBg}`}
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
        >
            <AnimatePresence>
                {isModalOpen && <AuthModal closeModal={() => setIsModalOpen(false)} darkMode={darkMode} />}
            </AnimatePresence>

            

            {/* Navbar */}
            <nav className={`fixed top-0 left-0 w-full z-40 backdrop-blur-md py-4 px-6 transition-colors duration-300 ${navBg}`}>
                <div className="max-w-6xl mx-auto flex justify-between items-center">
                    <a href="#hero" className={`font-bold text-xl tracking-tight ${primaryText}`}>
                        Health<span className={accentText}>Chain</span>
                    </a>
                    <ul className="hidden md:flex space-x-7 items-center text-sm font-medium">
                        <li><a href="#hero" className={`${mutedText} hover:text-[#0e7c7b] transition-colors`}>Home</a></li>
                        <li><a href="#about" className={`${mutedText} hover:text-[#0e7c7b] transition-colors`}>About</a></li>
                        <li><a href="#features" className={`${mutedText} hover:text-[#0e7c7b] transition-colors`}>Features</a></li>
                        <li><a href="#team" className={`${mutedText} hover:text-[#0e7c7b] transition-colors`}>Team</a></li>
                        <li>
                            <button
                                onClick={() => setDarkMode(!darkMode)}
                                aria-label="Toggle theme"
                                className={`p-2 rounded-full border transition-all ${darkMode ? 'border-zinc-700 bg-zinc-800 text-amber-300 hover:bg-zinc-700' : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-100'}`}
                            >
                                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                            </button>
                        </li>
                        <li>
                            <motion.button
                                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                onClick={() => setIsModalOpen(true)}
                                className={`font-semibold px-5 py-2.5 rounded-xl shadow-sm transition-all ${primaryBtn}`}
                            >
                                Login / Register
                            </motion.button>
                        </li>
                    </ul>
                    <div className="flex md:hidden items-center gap-2">
                        <button
                            onClick={() => setDarkMode(!darkMode)}
                            className={`p-2 rounded-full border ${darkMode ? 'border-zinc-700 bg-zinc-800 text-amber-300' : 'border-slate-300 bg-white text-slate-700'}`}
                        >
                            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                        </button>
                        <button onClick={() => setIsModalOpen(true)} className={`text-sm font-semibold px-4 py-2 rounded-lg ${primaryBtn}`}>
                            Login
                        </button>
                    </div>
                </div>
            </nav>

            {/* Hero Section */}
            <section id="hero" className="relative z-10 w-full px-6 pt-36 pb-24 lg:pt-44 lg:pb-32">
                <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-14 items-center">
                    <motion.div
                        className="lg:col-span-7 text-center lg:text-left"
                        initial={{ opacity: 0, y: 28 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65 }}
                    >
                        <div className={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-xs font-semibold tracking-wide mb-6 ${pillBg}`}>
                            <Sparkles className="w-3.5 h-3.5" />
                            Decentralized EHR Infrastructure
                        </div>

                        <h1 className={`text-4xl sm:text-5xl md:text-6xl font-semibold leading-[1.15] tracking-tight mb-6 ${primaryText}`}>
                            Healthcare records that{' '}
                            <span className={accentText}>put you in control</span>
                        </h1>

                        <p className={`text-lg md:text-xl max-w-xl mx-auto lg:mx-0 mb-9 leading-relaxed font-normal ${mutedText}`}>
                            A patient-first platform ensuring privacy, transparency, and tamper-proof access to electronic health records powered by Ethereum Sepolia & IPFS.
                        </p>

                        <div className="flex flex-wrap justify-center lg:justify-start gap-4">
                            <motion.button
                                onClick={() => setIsModalOpen(true)}
                                whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                                className={`inline-flex items-center gap-2 font-semibold px-8 py-4 rounded-xl shadow-md transition-all ${primaryBtn}`}
                            >
                                Get Started <ArrowRight className="w-4 h-4" />
                            </motion.button>
                            <a
                                href="#features"
                                className={`inline-flex items-center px-8 py-4 rounded-xl border font-semibold transition-all ${darkMode ? 'border-zinc-700 bg-zinc-800/60 text-zinc-100 hover:bg-zinc-800' : 'border-slate-300 bg-white text-[#18181b] hover:bg-slate-100'}`}
                            >
                                Explore Features
                            </a>
                        </div>

                        <div className={`mt-9 flex flex-wrap justify-center lg:justify-start gap-6 text-xs font-medium ${mutedText}`}>
                            <span className="flex items-center gap-1.5"><CheckCircle2 className={`w-4 h-4 ${accentText}`} /> On-Chain RBAC</span>
                            <span className="flex items-center gap-1.5"><CheckCircle2 className={`w-4 h-4 ${accentText}`} /> Pinata IPFS CIDs</span>
                            <span className="flex items-center gap-1.5"><CheckCircle2 className={`w-4 h-4 ${accentText}`} /> Zero Admin Override</span>
                        </div>
                    </motion.div>

                    {/* Animated Floating Preview Card */}
                    <motion.div
                        className="lg:col-span-5"
                        initial={{ opacity: 0, scale: 0.92, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }} transition={{ duration: 0.75, delay: 0.15 }}
                    >
                        <motion.div
                            animate={{ y: [0, -8, 0] }}
                            transition={{ duration: 6, repeat: Infinity, ease: 'easeInOut' }}
                            className={`rounded-3xl border p-6 backdrop-blur-xl shadow-xl ${cardBg}`}
                        >
                            <div className={`flex items-center justify-between pb-4 mb-5 border-b ${darkMode ? 'border-zinc-800' : 'border-slate-200'}`}>
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${darkMode ? 'bg-teal-400/15 text-[#2dd4bf]' : 'bg-[#0e7c7b]/10 text-[#0e7c7b]'}`}>
                                        <Activity className="w-5 h-5" />
                                    </div>
                                    <div className="text-left">
                                        <p className="text-sm font-semibold">Live Record Anchor</p>
                                        <p className={`text-xs ${mutedText}`}>Sepolia Block Confirmed</p>
                                    </div>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-[11px] font-semibold ${darkMode ? 'bg-teal-400/15 text-[#2dd4bf]' : 'bg-[#0e7c7b]/10 text-[#0e7c7b]'}`}>
                                    VERIFIED
                                </span>
                            </div>
                            <div className="space-y-3 font-mono text-xs text-left">
                                <div className={`p-3.5 rounded-xl ${darkMode ? 'bg-zinc-900' : 'bg-slate-100'}`}>
                                    <span className="text-zinc-500">IPFS CID</span>
                                    <p className={`mt-1 truncate ${accentText}`}>
                                        QmXoypizjW3WknFiJnKLwHCnL72vedxjQkDDP1mXWo6uco
                                    </p>
                                </div>
                                <div className="grid grid-cols-2 gap-3">
                                    <div className={`p-3.5 rounded-xl ${darkMode ? 'bg-zinc-900' : 'bg-slate-100'}`}>
                                        <span className="text-zinc-500">Owner ID</span>
                                        <p className={`mt-1 font-semibold ${accentText}`}>PATIENT-1001</p>
                                    </div>
                                    <div className={`p-3.5 rounded-xl ${darkMode ? 'bg-zinc-900' : 'bg-slate-100'}`}>
                                        <span className="text-zinc-500">Access</span>
                                        <p className="mt-1 font-semibold">Immutable</p>
                                    </div>
                                </div>
                            </div>
                        </motion.div>
                    </motion.div>
                </div>
            </section>

            {/* About Section */}
            <section id="about" className={`relative z-10 py-24 px-6 border-t ${darkMode ? 'border-zinc-800' : 'border-slate-200'}`}>
                <div className="max-w-4xl mx-auto text-center">
                    <motion.h2
                        className="text-3xl md:text-5xl font-semibold tracking-tight mb-6"
                        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
                    >
                        Built for <span className={accentText}>absolute trust</span>
                    </motion.h2>
                    <motion.p
                        className={`text-lg md:text-xl leading-relaxed ${mutedText}`}
                        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: 0.1 }}
                    >
                        HealthChain is designed to revolutionize how healthcare records are managed. By leveraging blockchain technology, we ensure your medical history is secure, tamper-proof, and accessible only to authorized individuals.
                    </motion.p>
                </div>
            </section>

            {/* Features Section */}
            <section id="features" className="relative z-10 py-24 px-6">
                <div className="max-w-6xl mx-auto text-center">
                    <motion.h2
                        className="text-3xl md:text-5xl font-semibold tracking-tight mb-16"
                        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
                    >
                        Our <span className={accentText}>Key Features</span>
                    </motion.h2>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {featureCardsData.map((card, index) => {
                            const IconComponent = card.icon;
                            return (
                                <motion.div
                                    key={card.id}
                                    className={`p-7 rounded-2xl border backdrop-blur-md transition-all hover:shadow-lg text-left ${cardBg}`}
                                    initial={{ opacity: 0, y: 30 }}
                                    whileInView={{ opacity: 1, y: 0 }}
                                    whileHover={{ y: -6 }}
                                    viewport={{ once: true }}
                                    transition={{ duration: 0.5, delay: index * 0.08 }}
                                >
                                    <div className={`p-3 rounded-xl mb-5 inline-block bg-gradient-to-br ${card.color} shadow-sm`}>
                                        <IconComponent className="w-6 h-6 text-white" />
                                    </div>
                                    <h3 className="text-lg font-semibold mb-2">{card.title}</h3>
                                    <p className={`text-sm leading-relaxed ${mutedText}`}>{card.description}</p>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </section>
            
            {/* Team Section */}
            <section id="team" className={`relative z-10 py-24 px-6 border-t ${darkMode ? 'border-zinc-800' : 'border-slate-200'}`}>
                <div className="max-w-6xl mx-auto text-center">
                    <motion.h2
                        className="text-3xl md:text-4xl font-semibold tracking-tight mb-4"
                        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}
                    >
                        Developed & <span className={accentText}>Designed By</span>
                    </motion.h2>
                    <motion.p
                        className={`text-lg mb-12 ${mutedText}`}
                        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.1 }}
                    >
                        Meet the developers behind HealthChain
                    </motion.p>
                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        <motion.a 
                            href="https://www.linkedin.com/in/om-jaiswal-1b315126b/" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className={`p-8 rounded-2xl border block transition-all ${cardBg}`}
                            whileHover={{ y: -5 }} 
                            transition={{ duration: 0.3 }}
                        >
                            <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-2xl font-bold shadow-sm mb-4 ${darkMode ? 'bg-[#2dd4bf] text-zinc-950' : 'bg-[#0e7c7b] text-white'}`}>O</div>
                            <h3 className="text-xl font-semibold mb-1">Om Jaiswal</h3>
                            <p className={`text-sm ${mutedText}`}>Student of Data Science department (MUJ)</p>
                        </motion.a>
                        <motion.div
                            className={`p-8 rounded-2xl border transition-all ${cardBg}`}
                            whileHover={{ y: -5 }}
                            transition={{ duration: 0.3 }}
                        >
                            <div className={`w-16 h-16 mx-auto rounded-2xl flex items-center justify-center text-2xl font-bold shadow-sm mb-4 ${darkMode ? 'bg-[#2dd4bf] text-zinc-950' : 'bg-[#0e7c7b] text-white'}`}>S</div>
                            <h3 className="text-xl font-semibold mb-1">Shreya Singh</h3>
                            <p className={`text-sm ${mutedText}`}>Student of Data Science department (MUJ)</p>
                        </motion.div>
                    </div>
                </div>
            </section>

            <footer className={`relative z-10 py-10 text-center text-sm border-t ${darkMode ? 'bg-[#1a1a1a] border-zinc-800 text-zinc-400' : 'bg-white border-slate-200 text-slate-500'}`}>
                <div className="max-w-6xl mx-auto px-6">
                    <p>© 2026 HealthChain. All rights reserved.</p>
                </div>
            </footer>
        </div>
    );
}

//--- Dashboard Components ---
function PatientDashboard() {
    const [userInfo, setUserInfo] = useState(null);
    const [records, setRecords] = useState([]);
    const [idToManage, setIdToManage] = useState('');
    const [manageType, setManageType] = useState('doctor'); 
    const [loading, setLoading] = useState(true);
    const [isTxLoading, setIsTxLoading] = useState(false);
    const [txStep, setTxStep] = useState(0);

    useEffect(() => {
        const stored = JSON.parse(localStorage.getItem('userInfo'));
        if (stored) { 
            setUserInfo(stored); 
            fetchRecords(stored.id);
        }
    }, []);

    const fetchRecords = async (id) => {
        try { const res = await axios.get(`${BASE_URL}/api/records/${id}`); setRecords(res.data); } 
        catch (e) { console.error(e); } finally { setLoading(false); }
    };

    const handleAccess = async (action, overrideId = null, overrideType = null) => {
        const id = overrideId || idToManage;
        const type = overrideType || manageType;

        if (!id) return;

        setIsTxLoading(true); setTxStep(0);
        try {
            setTxStep(1);
            await axios.post(`${BASE_URL}/api/access/${action}-${type}`, { 
                patientId: userInfo.id, 
                [type + 'Id']: id 
            });
            setTxStep(2);
            setIdToManage('');
            alert(`Permissions successfully ${action}ed on the blockchain.`);
        } catch (e) { 
            console.error(e);
            alert("Blockchain transaction failed."); 
        }
        finally { setTimeout(() => {
            setIsTxLoading(false);
            fetchRecords(userInfo.id);
        }, 1000); }
    };

    if (!userInfo) return null;

    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            <TransactionStepper isOpen={isTxLoading} currentStep={txStep} steps={["Authenticating Request", "Broadcasting to Sepolia", "Confirming Permission"]} />
            <header className="bg-white shadow-md"><nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center"><h1 className="text-2xl font-bold text-[#0e7c7b]">Patient Dashboard</h1><div className="flex items-center space-x-4"><div><span className="text-gray-700">Welcome, </span><span className="font-semibold text-gray-900">{userInfo.name || userInfo.id}</span></div><LogoutButton /></div></nav></header>
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center"><FileText className="mr-2 text-[#0e7c7b]" /> Your Medical Records</h2>
                    {loading ? <div className="p-12 text-center"><Loader2 className="w-10 h-10 animate-spin text-[#0e7c7b] mx-auto" /></div> : 
                     records.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">{records.map((r, i) => <RecordCard key={i} record={r} />)}</div>
                     ) : <EmptyState title="No Records Found" description="Records shared with you by professionals will appear here securely." />}
                </div>

                <div className="space-y-6">
                    <div className="bg-white p-6 rounded-lg shadow h-fit border-t-4 border-[#0e7c7b]">
                        <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center"><Settings className="mr-2 w-5 h-5 text-[#0e7c7b]" /> Manage Access</h2>
                        <div className="space-y-4 text-left">
                            <div>
                                <label className="block text-gray-700 font-medium mb-2 text-xs uppercase tracking-wide">Select Provider Type</label>
                                <select value={manageType} onChange={e => setManageType(e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50 focus:ring-2 ring-[#0e7c7b] outline-none transition-all">
                                    <option value="doctor">Doctor</option>
                                    <option value="diagnostic">Diagnostic Center</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-gray-700 font-medium mb-2 text-sm uppercase tracking-wide">Enter ID</label>
                                <input type="text" value={idToManage} onChange={e => setIdToManage(e.target.value)} placeholder="e.g. DIAG-3001" className="w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b] transition-all" />
                            </div>
                            <div className="flex gap-2 pt-2">
                                <button onClick={() => handleAccess('grant')} className="flex-1 bg-green-500 text-white font-bold py-3 rounded-lg hover:bg-green-600 transition-all flex items-center justify-center shadow-md"><UserPlus className="w-5 h-5 mr-2" /> Grant</button>
                                <button onClick={() => handleAccess('revoke')} className="flex-1 bg-red-500 text-white font-bold py-3 rounded-lg hover:bg-red-600 transition-all flex items-center justify-center shadow-md"><UserX className="w-5 h-5 mr-2" /> Revoke</button>
                            </div>
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function ProfessionalDashboard({ role }) {
    const [userInfo, setUserInfo] = useState(null);
    const [patientId, setPatientId] = useState('');
    const [records, setRecords] = useState(null);
    const [uploadData, setUploadData] = useState({ title: '', file: null });
    const [isTxLoading, setIsTxLoading] = useState(false);
    const [txStep, setTxStep] = useState(0);
    const [message, setMessage] = useState('');

    useEffect(() => {
        const stored = JSON.parse(localStorage.getItem('userInfo'));
        if (stored) setUserInfo(stored);
    }, []);

    const handleSearch = async (e) => {
        if (e) e.preventDefault();
        setTxStep(0); setIsTxLoading(true);
        setMessage('');
        try {
            const endpoint = role === 'doctor' ? 'doctor' : 'diagnostic';
            const res = await axios.post(`${BASE_URL}/api/${endpoint}/records`, { 
                patientId, [`${role}Id`]: userInfo.id 
            });
            setRecords(res.data);
            if (res.data.length === 0) setMessage('No records found for this patient.');
        } catch (e) { 
            setRecords([]); 
            setMessage(e.response?.data?.message || 'Access Denied or Patient not found.');
        }
        finally { setIsTxLoading(false); }
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        setIsTxLoading(true); setTxStep(0);
        const formData = new FormData();
        formData.append('file', uploadData.file);
        formData.append('patientId', patientId);
        formData.append('uploaderId', userInfo.id);
        formData.append('fileType', uploadData.title);

        try {
            setTxStep(1);
            await axios.post(`${BASE_URL}/api/upload`, formData);
            setTxStep(2);
            setUploadData({ title: '', file: null });
            handleSearch();
        } catch (e) { alert("Upload failed or Access Denied."); }
        finally { setTimeout(() => setIsTxLoading(false), 1000); }
    };

    if (!userInfo) return null;

    return (
        <div className="min-h-screen bg-gray-50 font-sans">
            <TransactionStepper isOpen={isTxLoading} currentStep={txStep} steps={["Connecting to Network", "Uploading to IPFS", "Mining Blockchain Block"]} />
            <header className="bg-white shadow-md">
                <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
                    <h1 className="text-2xl font-bold text-[#0e7c7b] capitalize">{role} Dashboard</h1>
                    <div className="flex items-center space-x-4">
                        <div className="text-right">
                            <span className="text-gray-700">Welcome, </span>
                            <span className="font-semibold text-gray-900">{userInfo.name}</span>
                        </div>
                        <LogoutButton />
                    </div>
                </nav>
            </header>
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="space-y-6">
                    <form onSubmit={handleSearch} className="bg-white p-6 rounded-lg shadow text-left">
                        <h2 className="text-xl font-semibold mb-4 text-gray-800">Patient Lookup</h2>
                        <div className="flex gap-2">
                            <input type="text" value={patientId} onChange={e => setPatientId(e.target.value)} placeholder="PATIENT-XXXX" className="flex-1 p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b]" required />
                            <button type="submit" className="p-3 bg-[#0e7c7b] text-white rounded-lg hover:bg-[#0a5f5e] shadow-md transition-all"><Search /></button>
                        </div>
                    </form>
                    
                    {records && (
                        <form onSubmit={handleUpload} className="bg-white p-6 rounded-lg shadow animate-in fade-in slide-in-from-top-4 duration-500 text-left">
                            <h2 className="text-xl font-semibold mb-4 text-gray-800">Upload New File</h2>
                            <div className="space-y-4">
                                <div><label className="block text-gray-700 font-medium mb-1 text-sm uppercase tracking-wide">Record Title</label><input type="text" value={uploadData.title} onChange={e => setUploadData({...uploadData, title: e.target.value})} placeholder="e.g. Chest X-Ray" className="w-full p-3 border rounded-lg outline-none focus:ring-2 ring-[#0e7c7b]" required /></div>
                                <div><label className="block text-gray-700 font-medium mb-1 text-sm uppercase tracking-wide">Select File</label><input type="file" onChange={e => setUploadData({...uploadData, file: e.target.files[0]})} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-[#0e7c7b] hover:file:bg-teal-100" required /></div>
                                <button type="submit" className="w-full bg-green-500 text-white font-bold py-3 rounded-lg hover:bg-green-600 shadow-md transition-all flex items-center justify-center"><Upload className="mr-2" /> Upload to EHR</button>
                            </div>
                        </form>
                    )}
                </div>
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow min-h-[400px]">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800">Authorized Records</h2>
                    {message && <div className="mb-4 p-3 bg-gray-50 border border-gray-100 rounded-lg text-gray-600 text-sm italic">{message}</div>}
                    {records ? (
                        records.length > 0 ? (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">{records.map((r, i) => <RecordCard key={i} record={r} />)}</div>
                        ) : <EmptyState title="No Records Accessible" description="Search for a patient or check your permissions if you believe this is an error." />
                    ) : <EmptyState title="Find a Patient" description="Enter a Patient ID on the left to view or upload medical history." />}
                </div>
            </main>
        </div>
    );
}

function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<LandingPage />} />
                <Route path="/patient" element={<PatientDashboard />} />
                <Route path="/doctor" element={<ProfessionalDashboard role="doctor" />} />
                <Route path="/diagnostic" element={<ProfessionalDashboard role="diagnostic" />} />
            </Routes>
        </Router>
    );
}

export default App;