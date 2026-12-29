/**
 * @type import('hardhat/config').HardhatUserConfig
 * * PHASE 1: Configuration for Global Testnet Deployment
 * This file tells Hardhat how to talk to the Sepolia network using Alchemy.
 */

require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config();

// We fetch sensitive data from the .env file to keep it secure
const ALCHEMY_RPC_URL = process.env.ALCHEMY_RPC_URL || "";
const PRIVATE_KEY = process.env.PRIVATE_KEY || "";

module.exports = {
  solidity: "0.8.20",
  networks: {
    // This is the network we've been using (localhost)
    localhost: {
      url: "http://127.0.0.1:8545",
    },
    // This is the new Global Testnet configuration
    sepolia: {
      url: ALCHEMY_RPC_URL,
      accounts: [PRIVATE_KEY],
      chainId: 11155111,
    },
  },
};