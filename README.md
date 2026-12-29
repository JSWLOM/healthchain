# 🏥 HealthChain: Decentralized EHR System

> **Patient-centric medical records secured by blockchain — because your health data belongs to you.**

[![Live Demo](https://img.shields.io/badge/Live%20Demo-healthchain.jswlom.space-00c896?style=for-the-badge&logo=vercel)](https://healthchain.jswlom.space)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)
[![Solidity](https://img.shields.io/badge/Solidity-0.8.x-363636?style=for-the-badge&logo=solidity)](https://soliditylang.org)
[![Node.js](https://img.shields.io/badge/Node.js-v16+-339933?style=for-the-badge&logo=node.js)](https://nodejs.org)

HealthChain is a production-grade, decentralized Electronic Health Record (EHR) platform built on a **Hybrid Web3 architecture**. It combines the speed of traditional databases with the trustlessness of blockchain, returning complete data ownership to patients while enabling seamless, verifiable access for authorized healthcare professionals.

---

## 🌟 Key Features

| Feature | Description |
|---|---|
| 🔐 **Patient Ownership** | Patients are the sole authority to grant or revoke access — no intermediary can override this |
| ⛓️ **Immutable Audit Trail** | Every permission change and record upload is anchored to the Ethereum Sepolia blockchain |
| 🌐 **Decentralized Storage** | Medical files are stored on IPFS via Pinata — no single point of failure, no central server holding your data |
| ⚡ **Hybrid Architecture** | MongoDB Atlas handles fast metadata lookups; blockchain enforces integrity and access control |
| 📡 **Real-time Feedback** | Transaction Stepper UI gives users live blockchain mining and IPFS pinning status updates |
| 🔒 **Cryptographic Identity** | Passwords hashed with Bcrypt; private keys never leave the backend environment |

---

## 🛠️ Tech Stack

### Frontend
- **React.js (Vite)** — component-based UI with hooks
- **Tailwind CSS** — utility-first responsive styling
- **Framer Motion** — fluid UI animations
- **Lucide Icons** — consistent iconography
- **Ethers.js** — wallet and contract interaction

### Backend
- **Node.js + Express.js** — REST API layer
- **MongoDB Atlas** — user authentication and off-chain metadata storage
- **Bcrypt** — password hashing
- **Multer & Pinata SDK** — IPFS file pinning via stream upload
- **Ethers.js** — server-side contract interaction for write operations

### Blockchain
- **Solidity** — smart contract for access control and CID linking
- **Hardhat** — contract compilation, testing, and deployment
- **Ethereum Sepolia Testnet** — decentralized permission ledger

### Infrastructure
- **Vercel** — frontend deployment with CDN and custom domain
- **Koyeb** — backend deployment with persistent processes

---

## 📐 System Architecture

HealthChain uses a **"Hybrid Web3"** approach — combining the performance of Web2 infrastructure with the trustlessness of blockchain:

```text
┌──────────────┐        ┌──────────────────────┐        ┌───────────────────┐
│   Patient /  │        │   Node.js Backend    │        │  Ethereum Sepolia │
│   Doctor UI  │◄──────►│  Express + MongoDB   │◄──────►│   Smart Contract  │
│ (React/Vite) │        │  Auth + Metadata     │        │  Access Control   │
└──────────────┘        └──────────┬───────────┘        └───────────────────┘
                                   │                              ▲
                                   ▼                              │
                         ┌──────────────────┐           CID anchored on-chain
                         │   Pinata / IPFS  │
                         │  Decentralized   │
                         │  File Storage    │
                         └──────────────────┘

### Data Flow

1. **Identity** — Users register via the Express backend; passwords are hashed with Bcrypt and unique sequential IDs (`PATIENT-1001`, `DOCTOR-2001`, `DIAG-3001`) are stored in MongoDB Atlas.
2. **Permissions** — Patients grant or revoke access to Doctor/Diagnostic IDs; permissions are updated on-chain via the smart contract.
3. **Storage** — Authorized healthcare professionals upload files; the backend streams them to IPFS via Pinata and receives a Content Identifier (CID).
4. **Linking** — The backend dynamically estimates gas and anchors the CID to the patient's on-chain record.
5. **Retrieval** — Patients and authorized providers fetch CIDs from the smart contract and view/download files through the IPFS gateway.

---

## 🔄 Workflow

```text
Patient Registers
      │
      ▼
Patient grants access ──► Smart Contract updated on-chain
      │
      ▼
Doctor / Diagnostic searches Patient ID ──► Contract verifies permission
      │
      ▼
Report uploaded ──► File streamed to IPFS → CID returned
      │
      ▼
CID anchored on Ethereum ──► Permanent, tamper-proof record
      │
      ▼
Patient logs in ──► Views / downloads report via IPFS gateway
```

---

## 📁 Project Structure

```text
healthchain/
├── frontend/               # React + Vite application (deployed on Vercel)
│   ├── src/
│   ├── public/
│   ├── vercel.json
│   └── package.json
├── backend/                # Node.js + Express API (deployed on Koyeb)
│   ├── index.js
│   ├── EHR_ABI.json
│   └── package.json
├── blockchain/             # Hardhat project & Solidity smart contracts
│   ├── contracts/EHR.sol
│   ├── scripts/deploy.js
│   ├── hardhat.config.js
│   └── package.json
├── .gitignore
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

- Node.js v16+
- MetaMask Wallet with Sepolia test ETH ([faucet](https://sepoliafaucet.com))
- [Alchemy](https://www.alchemy.com) or [Infura](https://infura.io) API key (Sepolia RPC)
- [Pinata](https://pinata.cloud) API key and secret
- MongoDB Atlas cluster

### 1. Clone the Repository

```bash
git clone https://github.com/JSWLOM/healthchain.git
cd healthchain
```

### 2. Setup Backend

```bash
cd backend
npm install
```

Create a `.env` file in `backend/`:

```env
MONGO_URI=your_mongodb_atlas_connection_string
PINATA_API_KEY=your_pinata_api_key
PINATA_SECRET_API_KEY=your_pinata_secret
BACKEND_PRIVATE_KEY=your_wallet_private_key
ALCHEMY_RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your_key
EHR_CONTRACT_ADDRESS=your_deployed_contract_address
PORT=5000
```

Start the backend server:

```bash
npm start
```

### 3. Setup Frontend

```bash
cd ../frontend
npm install
npm run dev
```

### 4. Blockchain (Optional — for testing or redeploying contracts)

```bash
cd ../blockchain
npm install
npx hardhat compile
npx hardhat test
```

---

## 🔐 Smart Contract Overview

The `EHR.sol` contract manages access permissions and CID record anchoring:

- **Access Control Mapping:** Tracks whether a given `DoctorID` or `DiagnosticID` is authorized for a `PatientID`.
- **Record Storage:** Links IPFS CIDs, uploader IDs, file types, and timestamps to each patient.
- **Core Functions:**
  - `grantDoctorAccess` / `revokeDoctorAccess`
  - `grantDiagnosticAccess` / `revokeDiagnosticAccess`
  - `addRecord`
  - `checkDiagnosticAccess`
  - `getRecords` / `getRecordsForDoctor`

All permission changes and record additions emit on-chain events, forming an immutable audit log.

---

## 👥 Team

| Name | Role |
|---|---|
| **Om Jaiswal** | Full-Stack & Blockchain — Data Science, Manipal University Jaipur |
| **Shreya Singh** | Frontend (UI/UX) — Data Science, Manipal University Jaipur |

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details.

---

<div align="center">
  Developed with ❤️ as a secure solution for modern healthcare.<br/>
  <sub>Built on Ethereum Sepolia Testnet — not for production medical use.</sub>
</div>                         