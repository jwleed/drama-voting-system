const { ethers } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const deploymentPath = path.join(__dirname, "../deployment.json");
  const deployment = JSON.parse(fs.readFileSync(deploymentPath, "utf8"));

  console.log("=== 배포 검증 ===");
  console.log("Contract:", deployment.contractAddress);
  console.log("Network:", deployment.network, "(chainId:", deployment.chainId + ")");
  console.log("DeployedAt:", deployment.deployedAt);

  const DramaVoting = await ethers.getContractFactory("DramaVoting");
  const contract = DramaVoting.attach(deployment.contractAddress);

  const owner = await contract.owner();
  const registeredCount = await contract.registeredDramaCount();

  console.log("\n=== 온체인 상태 확인 ===");
  console.log("owner():", owner);
  console.log("registeredDramaCount():", registeredCount.toString());

  const deployerMatch = owner.toLowerCase() === deployment.deployerAddress.toLowerCase();
  console.log("owner == deployer:", deployerMatch ? "✅ 일치" : "❌ 불일치");

  if (!deployerMatch) {
    console.error("ERROR: owner 주소가 배포자와 다릅니다!");
    process.exit(1);
  }

  console.log("\n✅ 배포 검증 완료");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
