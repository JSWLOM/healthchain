const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const pinataSDK = require('@pinata/sdk');
const stream = require('stream');
const { ethers } = require('ethers');
const EHR_ABI = require('./EHR_ABI.json');
require('dotenv').config();

const app = express();
const pinata = new pinataSDK(process.env.PINATA_API_KEY, process.env.PINATA_SECRET_API_KEY);

// --- Ethers & Global Smart Contract Setup ---
const provider = new ethers.JsonRpcProvider(process.env.ALCHEMY_RPC_URL); 
const wallet = new ethers.Wallet(process.env.BACKEND_PRIVATE_KEY, provider);
const ehrContract = new ethers.Contract(process.env.EHR_CONTRACT_ADDRESS, EHR_ABI.abi, wallet);

app.use(cors());
app.use(express.json());

const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ Successfully connected to MongoDB!'))
  .catch(err => console.error('❌ MongoDB Connection error:', err));

/**
 * Permanent Fix: Robust Gas Management (Conflict Resolved)
 * Ensures maxFeePerGas is always greater than or equal to maxPriorityFeePerGas.
 * This solves "priorityFee cannot be more than maxFee" and "txpool is full".
 */
async function getGasOverrides() {
    try {
        const feeData = await provider.getFeeData();
        
        // 1. Calculate an aggressive Priority Fee (Tip) - 2x current recommendation
        const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas 
            ? (feeData.maxPriorityFeePerGas * 200n) / 100n 
            : ethers.parseUnits('2', 'gwei');

        // 2. Calculate Base Fee (Total Max - Priority Fee)
        const currentBaseFee = feeData.maxFeePerGas && feeData.maxPriorityFeePerGas
            ? feeData.maxFeePerGas - feeData.maxPriorityFeePerGas
            : ethers.parseUnits('1', 'gwei');

        // 3. Set Max Fee to (Base Fee * 2) + Priority Fee
        // This ensures we always have a high total budget that covers our high tip.
        const maxFeePerGas = (currentBaseFee * 200n) / 100n + maxPriorityFeePerGas;

        return {
            maxPriorityFeePerGas,
            maxFeePerGas,
            gasLimit: 600000n // Hardcoded safe limit to bypass estimateGas failures
        };
    } catch (error) {
        console.error("⚠️ Gas estimation failed, using safe fallback:", error.message);
        return { 
            gasLimit: 800000n,
            maxPriorityFeePerGas: ethers.parseUnits('3', 'gwei'),
            maxFeePerGas: ethers.parseUnits('50', 'gwei') 
        }; 
    }
}

// --- Schemas & Models ---
const counterSchema = new mongoose.Schema({ _id: { type: String, required: true }, sequence_value: { type: Number, default: 0 }});
const Counter = mongoose.model('Counter', counterSchema);

const patientSchema = new mongoose.Schema({ patientId: { type: String, unique: true }, name: { type: String, required: true }, password: { type: String, required: true }, registrationDate: { type: Date, default: Date.now }});
const Patient = mongoose.model('Patient', patientSchema);

const doctorSchema = new mongoose.Schema({ doctorId: { type: String, unique: true }, name: { type: String, required: true }, password: { type: String, required: true }, registrationDate: { type: Date, default: Date.now }});
const Doctor = mongoose.model('Doctor', doctorSchema);

const diagnosticCenterSchema = new mongoose.Schema({ diagnosticId: { type: String, unique: true }, name: { type: String, required: true }, password: { type: String, required: true }, registrationDate: { type: Date, default: Date.now }});
const DiagnosticCenter = mongoose.model('DiagnosticCenter', diagnosticCenterSchema);

async function getNextSequenceValue(sequenceName, prefix, start) { 
    const sequenceDocument = await Counter.findByIdAndUpdate( sequenceName, { $inc: { sequence_value: 1 } }, { new: true, upsert: true } ); 
    if (sequenceDocument.sequence_value === 1 && start > 1) { sequenceDocument.sequence_value = start; await sequenceDocument.save(); } 
    return `${prefix}-${sequenceDocument.sequence_value}`; 
}

// --- API Routes ---
app.get('/', (req, res) => res.send('EHR Blockchain Global Backend is running!'));

// Upload Endpoint
app.post('/api/upload', upload.single('file'), async (req, res) => {
    const { patientId, uploaderId, fileType } = req.body;
    
    // Detailed Debugging for 400 Errors
    if (!req.file || !patientId || !uploaderId || !fileType) {
        console.log("❌ Upload Blocked: Missing Fields", { 
            hasFile: !!req.file, 
            patientId, 
            uploaderId, 
            fileType 
        });
        return res.status(400).json({ message: 'Missing data. Ensure file and IDs are provided.' });
    }

    try {
        const pId = patientId.trim();
        const uId = uploaderId.trim();

        // Check Diagnostic Access before processing IPFS to save resources
        if (uId.startsWith('DIAG')) {
            const hasAccess = await ehrContract.checkDiagnosticAccess(pId, uId);
            if (!hasAccess) {
                console.log(`🚫 Access Denied: ${uId} is not authorized for patient ${pId}`);
                return res.status(403).json({ message: 'Access Denied: You are not authorized to upload for this patient.' });
            }
        }

        // Processing IPFS Upload
        const readableStreamForFile = new stream.Readable();
        readableStreamForFile.push(req.file.buffer);
        readableStreamForFile.push(null);
        
        const pinataResult = await pinata.pinFileToIPFS(readableStreamForFile, { pinataMetadata: { name: fileType } });
        const cid = pinataResult.IpfsHash;

        // Blockchain Transaction
        const overrides = await getGasOverrides();
        const tx = await ehrContract.addRecord(cid, pId, uId, fileType, overrides);
        console.log(`⏳ Upload Tx Submitted: ${tx.hash}`);
        await tx.wait();
        
        res.status(200).json({ message: 'Record added!', cid, transactionHash: tx.hash });
    } catch (error) {
        console.error("❌ Upload Error:", error.message);
        res.status(500).json({ message: 'Blockchain transaction failed', error: error.message });
    }
});

app.get('/api/records/:patientId', async (req, res) => {
    try {
        const records = await ehrContract.getRecords(req.params.patientId.trim());
        const formatted = records.map(r => ({ 
            cid: r.cid, patientId: r.patientId, uploaderId: r.uploaderId, 
            fileType: r.fileType, timestamp: new Date(Number(r.timestamp) * 1000).toLocaleString() 
        }));
        res.status(200).json(formatted);
    } catch (error) { res.status(500).json({ message: 'Fetch failed', error: error.message }); }
});

// --- Access Control: Doctor ---

app.post('/api/access/grant-doctor', async (req, res) => {
    const { patientId, doctorId } = req.body;
    const pId = patientId.trim();
    const dId = doctorId.trim();
    try {
        const overrides = await getGasOverrides();
        const tx = await ehrContract.grantDoctorAccess(pId, dId, overrides);
        await tx.wait();
        res.status(200).json({ message: 'Granted' });
    } catch (e) { 
        console.error("❌ Grant Doctor Error:", e.message);
        res.status(500).json({ message: 'Blockchain error. Doctor might already be authorized.', error: e.message }); 
    }
});

app.post('/api/access/revoke-doctor', async (req, res) => {
    const { patientId, doctorId } = req.body;
    const pId = patientId.trim();
    const dId = doctorId.trim();
    try {
        try {
            await ehrContract.revokeDoctorAccess.staticCall(pId, dId);
        } catch (simError) {
            console.log("⚠️ Contract simulation failed. Doctor is likely not authorized.");
            return res.status(400).json({ message: "Cannot revoke: This doctor is not currently authorized." });
        }

        const overrides = await getGasOverrides();
        const tx = await ehrContract.revokeDoctorAccess(pId, dId, overrides);
        console.log(`⏳ Revoke Transaction Sent: ${tx.hash}`);
        await tx.wait();
        res.status(200).json({ message: 'Revoked' });
    } catch (e) { 
        console.error("❌ Revoke Doctor Error:", e.message);
        res.status(500).json({ message: 'Blockchain error during revoke', error: e.message }); 
    }
});

// --- Access Control: Diagnostic ---

app.post('/api/access/grant-diagnostic', async (req, res) => {
    const { patientId, diagnosticId } = req.body;
    const pId = patientId.trim();
    const diagId = diagnosticId.trim();
    try {
        const overrides = await getGasOverrides();
        const tx = await ehrContract.grantDiagnosticAccess(pId, diagId, overrides);
        await tx.wait();
        res.status(200).json({ message: 'Granted' });
    } catch (e) { 
        console.error("❌ Grant Diagnostic Error:", e.message);
        res.status(500).json({ message: 'Blockchain error. Center might already be authorized.', error: e.message }); 
    }
});

app.post('/api/access/revoke-diagnostic', async (req, res) => {
    const { patientId, diagnosticId } = req.body;
    const pId = patientId.trim();
    const diagId = diagnosticId.trim();
    try {
        try {
            await ehrContract.revokeDiagnosticAccess.staticCall(pId, diagId);
        } catch (simError) {
            console.log("⚠️ Contract simulation failed. Diagnostic center is likely not authorized.");
            return res.status(400).json({ message: "Cannot revoke: This center is not currently authorized." });
        }

        const overrides = await getGasOverrides();
        const tx = await ehrContract.revokeDiagnosticAccess(pId, diagId, overrides);
        console.log(`⏳ Revoke Diagnostic Transaction Sent: ${tx.hash}`);
        await tx.wait();
        res.status(200).json({ message: 'Revoked' });
    } catch (e) { 
        console.error("❌ Revoke Diagnostic Error:", e.message);
        res.status(500).json({ message: 'Blockchain error during revoke', error: e.message }); 
    }
});

// --- Authentication ---

app.post('/api/login/:role', async (req, res) => {
    try {
        const { role } = req.params;
        const idField = role === 'patient' ? 'patientId' : role === 'doctor' ? 'doctorId' : 'diagnosticId';
        const user = await (role === 'patient' ? Patient : role === 'doctor' ? Doctor : DiagnosticCenter).findOne({ [idField]: req.body[idField] });
        if (!user || !(await bcrypt.compare(req.body.password, user.password))) return res.status(401).json({ message: 'Invalid credentials' });
        res.json({ user: { id: user[idField], name: user.name, role } });
    } catch (error) { res.status(500).json({ message: 'Login error' }); }
});

app.post('/api/register/:role', async (req, res) => {
    try {
        const { role } = req.params;
        const hashedPassword = await bcrypt.hash(req.body.password, 10);
        const idField = role === 'patient' ? 'patientId' : role === 'doctor' ? 'doctorId' : 'diagnosticId';
        const newId = await getNextSequenceValue(idField, role.toUpperCase(), role === 'patient' ? 1001 : role === 'doctor' ? 2001 : 3001);
        const newUser = new (role === 'patient' ? Patient : role === 'doctor' ? Doctor : DiagnosticCenter)({ name: req.body.name, password: hashedPassword, [idField]: newId });
        await newUser.save();
        res.json({ [idField]: newId });
    } catch (error) { res.status(500).json({ message: 'Registration error' }); }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`🚀 EHR Blockchain Backend Active on port ${PORT}`));