import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from "framer-motion";
import { 
  Shield, FileText, Check, Database, Lock, Globe, Cloud, 
  BarChart2, Download, UserPlus, Search, Upload, LogOut, 
  UserX, Activity, Pill, Bone, ClipboardList, Loader2, AlertCircle, Users, Settings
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
                        <h3 className="text-xl font-bold text-gray-800 mb-2 font-serif">Processing on Blockchain</h3>
                        <p className="text-gray-500 text-sm mb-6 font-sans">Sepolia nodes are validating your transaction. This usually takes 15-30 seconds.</p>
                        
                        <div className="space-y-4">
                            {steps.map((step, idx) => (
                                <div key={idx} className="flex items-center text-left font-sans">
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
                <h4 className="font-bold text-gray-800 truncate font-sans">{record.fileType}</h4>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500 font-sans">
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
    <div className="text-center py-12 px-6 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200 font-sans">
        <div className="bg-white w-16 h-16 rounded-xl shadow-sm flex items-center justify-center mx-auto mb-4 border border-gray-100">
            <FileText className="w-8 h-8 text-gray-300" />
        </div>
        <h3 className="text-lg font-bold text-gray-700">{title}</h3>
        <p className="text-gray-500 text-sm max-w-xs mx-auto mt-2">{description}</p>
    </div>
);

//--- Auth Modal Component ---
const AuthModal = ({ closeModal }) => {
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
            
            // FIX: Use navigate instead of window.location.href to prevent Vercel 404 errors
            navigate(`/${user.role}`);

        } catch (error) {
            setMessage(`Login failed: Invalid credentials.`);
        }
    };


    return (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex justify-center items-center font-sans" onClick={closeModal}>
            <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-md" onClick={e => e.stopPropagation()}>
                <div className="flex border-b-2 pb-4 mb-6 text-center">
                    <button onClick={() => setIsRegister(true)} className={`flex-1 text-lg font-semibold transition-colors ${isRegister ? 'text-teal-500' : 'text-gray-500'}`}>Register</button>
                    <button onClick={() => setIsRegister(false)} className={`flex-1 text-lg font-semibold transition-colors ${!isRegister ? 'text-teal-500' : 'text-gray-500'}`}>Login</button>
                </div>
                {isRegister ? (
                    <form onSubmit={handleRegister} className="space-y-4">
                        <div><label className="block text-gray-700 font-medium mb-2">I am a...</label><select value={regRole} onChange={(e) => setRegRole(e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50"><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="diagnostic">Diagnostic Center</option></select></div>
                        <div><label className="block text-gray-700 font-medium mb-2">Full Name</label><input type="text" value={regName} onChange={(e) => setRegName(e.target.value)} placeholder="e.g., John Doe" className="w-full p-3 border rounded-lg" required /></div>
                        <div><label className="block text-gray-700 font-medium mb-2">Password</label><input type="password" value={regPassword} onChange={(e) => setRegPassword(e.target.value)} placeholder="Enter a secure password" className="w-full p-3 border rounded-lg" required /></div>
                        <button type="submit" className="w-full bg-teal-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-teal-600 transition-all">Register</button>
                    </form>
                ) : (
                    <form onSubmit={handleLogin} className="space-y-4">
                        <div><label className="block text-gray-700 font-medium mb-2">Login as a...</label><select value={loginRole} onChange={(e) => setLoginRole(e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50"><option value="patient">Patient</option><option value="doctor">Doctor</option><option value="diagnostic">Diagnostic Center</option></select></div>
                        <div><label className="block text-gray-700 font-medium mb-2">Your Unique ID</label><input type="text" value={loginId} onChange={(e) => setLoginId(e.target.value)} placeholder="e.g., PATIENT-1001" className="w-full p-3 border rounded-lg" required /></div>
                        <div><label className="block text-gray-700 font-medium mb-2">Password</label><input type="password" value={loginPassword} onChange={(e) => setLoginPassword(e.target.value)} placeholder="Enter your password" className="w-full p-3 border rounded-lg" required /></div>
                        <button type="submit" className="w-full bg-teal-500 text-white font-bold py-3 px-4 rounded-lg hover:bg-teal-600 transition-all">Login</button>
                    </form>
                )}
                {message && <p className="mt-4 text-center text-sm text-gray-600 bg-gray-100 p-3 rounded-lg">{message}</p>}
            </div>
        </div>
    );
};

function LandingPage() {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const featureCardsData = [ 
        { id: 1, title: "Secure & Encrypted", description: "Your health data is protected with state-of-the-art encryption methods.", icon: Lock, color: "from-blue-500 to-indigo-500" }, 
        { id: 2, title: "Decentralized Control", description: "You have full ownership and control over who accesses your records.", icon: Globe, color: "from-green-500 to-emerald-500" }, 
        { id: 3, title: "Seamless Integration", description: "Easily integrate and share data with multiple healthcare providers.", icon: Cloud, color: "from-purple-500 to-fuchsia-500" }, 
        { id: 4, title: "Transparent History", description: "A tamper-proof ledger ensures full transparency of all record changes.", icon: BarChart2, color: "from-orange-500 to-amber-500" } 
    ];

    return (
        <div className="min-h-screen flex flex-col bg-gradient-to-br from-gray-50 to-gray-100 text-gray-900">
            {isModalOpen && <AuthModal closeModal={() => setIsModalOpen(false)} />}
            
            <nav className="fixed top-0 left-0 w-full z-40 bg-white shadow-md py-4 px-6">
                <div className="max-w-6xl mx-auto flex justify-between items-center">
                    <a href="#hero" className="font-bold text-xl text-gray-900">HealthChain</a>
                    <ul className="hidden md:flex space-x-6 items-center">
                        <li><a href="#hero" className="text-gray-600 hover:text-teal-500 transition-colors">Home</a></li>
                        <li><a href="#about" className="text-gray-600 hover:text-teal-500 transition-colors">About</a></li>
                        <li><a href="#features" className="text-gray-600 hover:text-teal-500 transition-colors">Features</a></li>
                        <li><a href="#team" className="text-gray-600 hover:text-teal-500 transition-colors">Team</a></li>
                        <li>
                            <button onClick={() => setIsModalOpen(true)} className="bg-teal-500 text-white font-semibold px-4 py-2 rounded-lg shadow hover:bg-teal-600 transition-all">
                                Login / Register
                            </button>
                        </li>
                    </ul>
                </div>
            </nav>

            <section id="hero" className="relative w-full bg-gradient-to-br from-white via-gray-50 to-gray-100 py-36 px-6 text-center overflow-hidden pt-48">
                <motion.div className="relative max-w-5xl mx-auto p-6 z-30" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
                    <h1 className="font-serif text-4xl md:text-7xl font-extrabold text-gray-900 mb-4 tracking-tight">Secure Healthcare Records</h1>
                    <h2 className="font-serif text-3xl md:text-6xl font-light text-gray-400 mb-8">with Blockchain</h2>
                    <p className="font-sans text-lg md:text-xl text-gray-600 max-w-3xl mx-auto mb-10 leading-relaxed">
                        A patient-first platform ensuring privacy, transparency, and secure access to electronic health records.
                    </p>
                    <motion.button onClick={() => setIsModalOpen(true)} whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} className="inline-block bg-teal-500 text-white font-semibold px-10 py-4 rounded-2xl shadow-xl hover:bg-teal-600 transition-all font-sans">
                        Get Started
                    </motion.button>
                </motion.div>
            </section>

            <section id="about" className="py-24 px-6 bg-gradient-to-b from-gray-50 to-white">
                <div className="max-w-6xl mx-auto text-center">
                    <motion.h2 className="font-serif text-4xl md:text-6xl font-extrabold text-gray-900 mb-8" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
                        About US
                    </motion.h2>
                    <motion.p className="font-sans text-lg md:text-xl text-gray-700 max-w-3xl mx-auto leading-relaxed" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.2 }}>
                        HealthChain is designed to revolutionize how healthcare records are managed. By leveraging blockchain technology, we ensure your medical history is secure, tamper-proof, and accessible to authorized individuals.
                    </motion.p>
                </div>
            </section>

            <section id="features" className="py-24 px-6 bg-white">
                <div className="max-w-6xl mx-auto text-center">
                    <motion.h2 className="font-serif text-4xl md:text-6xl font-extrabold text-gray-900 mb-16" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
                        Our Key Features
                    </motion.h2>
                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
                        {featureCardsData.map((card, index) => {
                            const IconComponent = card.icon;
                            return (
                                <motion.div key={card.id} className="p-8 bg-white rounded-3xl shadow-xl border border-gray-100 transition-all transform hover:scale-105 hover:shadow-2xl" initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: index * 0.1 }}>
                                    <div className={`p-4 rounded-full mb-4 inline-block bg-gradient-to-br ${card.color}`}>
                                        <IconComponent className="w-8 h-8 text-white" />
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2 font-sans">{card.title}</h3>
                                    <p className="text-sm text-gray-600 font-sans">{card.description}</p>
                                </motion.div>
                            );
                        })}
                    </div>
                </div>
            </section>
            
            <section id="team" className="bg-gray-50 py-20 px-6">
                <div className="max-w-6xl mx-auto text-center">
                    <motion.h2 className="font-serif text-4xl font-bold text-gray-900 mb-4" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6 }}>
                        Developed & Designed By
                    </motion.h2>
                    <motion.p className="text-xl text-gray-600 mb-12 font-sans" initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.6, delay: 0.1 }}>
                        Meet the talented developers behind this project
                    </motion.p>
                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        <motion.a 
                            href="https://www.linkedin.com/in/om-jaiswal-1b315126b/" 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className="bg-white p-8 rounded-2xl shadow-xl border block hover:border-teal-500 transition-all" 
                            whileHover={{ y: -5 }} 
                            transition={{ duration: 0.3 }}
                        >
                            <div className="w-20 h-20 mx-auto bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">O</div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 font-sans">Om Jaiswal</h3>
                            <p className="text-gray-600 font-sans">Student of Data Science department(MUJ) </p>
                        </motion.a>
                        <motion.div className="bg-white p-8 rounded-2xl shadow-xl border" whileHover={{ y: -5 }} transition={{ duration: 0.3 }}>
                            <div className="w-20 h-20 mx-auto bg-gradient-to-r from-teal-500 to-green-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shadow-lg mb-4">S</div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 font-sans">Shreya Singh</h3>
                            <p className="text-gray-600 font-sans">Student of Data Science department(MUJ)</p>
                        </motion.div>
                    </div>
                </div>
            </section>

            <footer className="bg-gray-900 text-gray-300 py-16 font-sans text-center">
                <div className="max-w-6xl mx-auto px-6">
                    <p>© 2024 EHR Blockchain. All rights reserved.</p>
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
            setTxStep(1); // Prepared
            await axios.post(`${BASE_URL}/api/access/${action}-${type}`, { 
                patientId: userInfo.id, 
                [type + 'Id']: id 
            });
            setTxStep(2); // Finalized
            
            // Success cleanup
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
            <header className="bg-white shadow-md"><nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center"><h1 className="text-2xl font-bold text-teal-600 font-serif">Patient Dashboard</h1><div className="flex items-center space-x-4"><div><span className="text-gray-700">Welcome, </span><span className="font-semibold text-gray-900">{userInfo.name || userInfo.id}</span></div><LogoutButton /></div></nav></header>
            <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-8">
                
                {/* 1. Records List */}
                <div className="lg:col-span-2 bg-white p-6 rounded-lg shadow">
                    <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center"><FileText className="mr-2 text-teal-500" /> Your Medical Records</h2>
                    {loading ? <div className="p-12 text-center"><Loader2 className="w-10 h-10 animate-spin text-teal-500 mx-auto" /></div> : 
                     records.length > 0 ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">{records.map((r, i) => <RecordCard key={i} record={r} />)}</div>
                     ) : <EmptyState title="No Records Found" description="Records shared with you by professionals will appear here securely." />}
                </div>

                {/* 2. Management Sidebar */}
                <div className="space-y-6">
                    {/* Grant/Revoke Form */}
                    <div className="bg-white p-6 rounded-lg shadow h-fit border-t-4 border-teal-500">
                        <h2 className="text-xl font-semibold mb-4 text-gray-800 flex items-center"><Settings className="mr-2 w-5 h-5 text-teal-500" /> Manage Access</h2>
                        <div className="space-y-4 text-left">
                            <div>
                                <label className="block text-gray-700 font-medium mb-2 text-xs uppercase tracking-wide">Select Provider Type</label>
                                <select value={manageType} onChange={e => setManageType(e.target.value)} className="w-full p-3 border rounded-lg bg-gray-50 focus:ring-2 ring-teal-500 outline-none transition-all">
                                    <option value="doctor">Doctor</option>
                                    <option value="diagnostic">Diagnostic Center</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-gray-700 font-medium mb-2 text-sm uppercase tracking-wide">Enter ID</label>
                                <input type="text" value={idToManage} onChange={e => setIdToManage(e.target.value)} placeholder="e.g. DIAG-3001" className="w-full p-3 border rounded-lg outline-none focus:ring-2 ring-teal-500 transition-all" />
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
            setTxStep(1); // Uploading to network
            await axios.post(`${BASE_URL}/api/upload`, formData);
            setTxStep(2); // Mining
            setUploadData({ title: '', file: null });
            // Re-search to refresh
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
                    <h1 className="text-2xl font-bold text-teal-600 font-serif capitalize">{role} Dashboard</h1>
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
                            <input type="text" value={patientId} onChange={e => setPatientId(e.target.value)} placeholder="PATIENT-XXXX" className="flex-1 p-3 border rounded-lg outline-none focus:ring-2 ring-teal-500" required />
                            <button type="submit" className="p-3 bg-teal-500 text-white rounded-lg hover:bg-teal-600 shadow-md transition-all"><Search /></button>
                        </div>
                    </form>
                    
                    {records && (
                        <form onSubmit={handleUpload} className="bg-white p-6 rounded-lg shadow animate-in fade-in slide-in-from-top-4 duration-500 text-left">
                            <h2 className="text-xl font-semibold mb-4 text-gray-800">Upload New File</h2>
                            <div className="space-y-4 font-sans">
                                <div><label className="block text-gray-700 font-medium mb-1 text-sm uppercase tracking-wide">Record Title</label><input type="text" value={uploadData.title} onChange={e => setUploadData({...uploadData, title: e.target.value})} placeholder="e.g. Chest X-Ray" className="w-full p-3 border rounded-lg outline-none focus:ring-2 ring-teal-500" required /></div>
                                <div><label className="block text-gray-700 font-medium mb-1 text-sm uppercase tracking-wide">Select File</label><input type="file" onChange={e => setUploadData({...uploadData, file: e.target.files[0]})} className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100" required /></div>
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