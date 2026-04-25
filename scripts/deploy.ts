import { ethers, network } from "hardhat";

const REVIEW_WINDOW = 7 * 24 * 60 * 60; // 7 days
const PLATFORM_FEE_BPS = 0; // 0% in MVP
const FEE_RECIPIENT = "0x0000000000000000000000000000000000000000";

async function main() {
  const [deployer] = await ethers.getSigners();
  const balance = await ethers.provider.getBalance(deployer.address);

  console.log(`Network:      ${network.name} (chainId ${network.config.chainId ?? "?"})`);
  console.log(`Deployer:     ${deployer.address}`);
  console.log(`Balance:      ${ethers.formatEther(balance)} (native)`);
  console.log(`reviewWindow: ${REVIEW_WINDOW}s (${REVIEW_WINDOW / 86400} days)`);
  console.log(`platformFee:  ${PLATFORM_FEE_BPS} bps`);
  console.log(`feeRecipient: ${FEE_RECIPIENT}`);

  const Factory = await ethers.getContractFactory("EscrowStay");
  const escrow = await Factory.deploy(REVIEW_WINDOW, PLATFORM_FEE_BPS, FEE_RECIPIENT);
  await escrow.waitForDeployment();

  const address = await escrow.getAddress();
  console.log(`\nEscrowStay deployed to: ${address}`);
  console.log(`\nSet this in frontend/.env.local:`);
  console.log(`NEXT_PUBLIC_ESCROW_ADDRESS=${address}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
