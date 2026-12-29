const hre = require("hardhat");

async function main() {
  const ehr = await hre.ethers.deployContract("EHR");
  await ehr.waitForDeployment();
  console.log(`EHR Contract deployed to: ${ehr.target}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});