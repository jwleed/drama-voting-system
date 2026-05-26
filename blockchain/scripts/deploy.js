const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("Deploying DramaVoting contract...");
  console.log("Deployer address:", deployer.address);

  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Deployer balance:", ethers.formatEther(balance), "ETH");

  const DramaVoting = await ethers.getContractFactory("DramaVoting");
  const contract = await DramaVoting.deploy();
  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  console.log("DramaVoting deployed to:", contractAddress);

  const network = await ethers.provider.getNetwork();
  console.log("Network:", network.name, "(chainId:", network.chainId.toString() + ")");

  // 배포 결과를 파일로 저장
  const deploymentInfo = {
    contractAddress,
    deployerAddress: deployer.address,
    network: network.name,
    chainId: network.chainId.toString(),
    deployedAt: new Date().toISOString(),
  };

  const deploymentPath = path.join(__dirname, "../deployment.json");
  fs.writeFileSync(deploymentPath, JSON.stringify(deploymentInfo, null, 2));
  console.log("Deployment info saved to deployment.json");

  if (network.chainId === 11155111n) {
    console.log(
      "\nEtherscan verification URL:",
      `https://sepolia.etherscan.io/address/${contractAddress}`
    );
    console.log("\nTo verify source on Etherscan:");
    console.log(
      `npx hardhat verify --network sepolia ${contractAddress}`
    );
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
