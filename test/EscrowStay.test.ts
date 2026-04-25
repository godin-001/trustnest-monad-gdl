import { expect } from "chai";
import { ethers } from "hardhat";
import { time } from "@nomicfoundation/hardhat-network-helpers";
import type { Signer } from "ethers";

const REVIEW_WINDOW = 7 * 24 * 60 * 60; // 7 days
const ONE_DAY = 24 * 60 * 60;

const META_HASH = ethers.id("listing-1-metadata");
const TRAVELER_REVIEW = ethers.id("traveler-review-1");
const HOST_REVIEW = ethers.id("host-review-1");

async function deploy(feeBps = 0, feeRecipient = ethers.ZeroAddress) {
  const Factory = await ethers.getContractFactory("EscrowStay");
  const c = await Factory.deploy(REVIEW_WINDOW, feeBps, feeRecipient);
  await c.waitForDeployment();
  return c;
}

async function makeBooking(opts?: {
  amount?: bigint;
  startOffset?: number;
  endOffset?: number;
}) {
  const [_, traveler, host, outsider] = await ethers.getSigners();
  const escrow = await deploy();
  const now = await time.latest();
  const startDate = now + (opts?.startOffset ?? ONE_DAY);
  const endDate = startDate + (opts?.endOffset ?? ONE_DAY * 2);
  const amount = opts?.amount ?? ethers.parseEther("1");

  await escrow
    .connect(traveler)
    .createBooking(await host.getAddress(), startDate, endDate, amount, META_HASH);

  return { escrow, traveler, host, outsider, startDate, endDate, amount };
}

async function getId(escrow: any): Promise<bigint> {
  return (await escrow.nextBookingId()) - 1n;
}

describe("EscrowStay", () => {
  describe("createBooking", () => {
    it("traveler creates a request and emits BookingRequested", async () => {
      const [_, traveler, host] = await ethers.getSigners();
      const escrow = await deploy();
      const now = await time.latest();
      const start = now + ONE_DAY;
      const end = start + ONE_DAY * 2;
      const amount = ethers.parseEther("1");

      await expect(
        escrow
          .connect(traveler)
          .createBooking(await host.getAddress(), start, end, amount, META_HASH)
      )
        .to.emit(escrow, "BookingRequested")
        .withArgs(
          1n,
          await traveler.getAddress(),
          await host.getAddress(),
          start,
          end,
          amount,
          META_HASH
        );

      const b = await escrow.getBooking(1);
      expect(b.traveler).to.equal(await traveler.getAddress());
      expect(b.host).to.equal(await host.getAddress());
      expect(b.amount).to.equal(amount);
      expect(b.status).to.equal(1); // Requested
    });

    it("rejects bad inputs", async () => {
      const [_, traveler, host] = await ethers.getSigners();
      const escrow = await deploy();
      const now = await time.latest();

      await expect(
        escrow
          .connect(traveler)
          .createBooking(ethers.ZeroAddress, now + ONE_DAY, now + 2 * ONE_DAY, 1n, META_HASH)
      ).to.be.revertedWith("host=0");

      await expect(
        escrow
          .connect(traveler)
          .createBooking(await traveler.getAddress(), now + ONE_DAY, now + 2 * ONE_DAY, 1n, META_HASH)
      ).to.be.revertedWith("self booking");

      await expect(
        escrow
          .connect(traveler)
          .createBooking(await host.getAddress(), now - 10, now + 1000, 1n, META_HASH)
      ).to.be.revertedWith("start in past");

      await expect(
        escrow
          .connect(traveler)
          .createBooking(await host.getAddress(), now + ONE_DAY, now + ONE_DAY, 1n, META_HASH)
      ).to.be.revertedWith("end<=start");

      await expect(
        escrow
          .connect(traveler)
          .createBooking(await host.getAddress(), now + ONE_DAY, now + 2 * ONE_DAY, 0n, META_HASH)
      ).to.be.revertedWith("zero amount");
    });
  });

  describe("acceptBooking / rejectBooking", () => {
    it("host accepts a request", async () => {
      const { escrow, host } = await makeBooking();
      await expect(escrow.connect(host).acceptBooking(1)).to.emit(escrow, "BookingAccepted").withArgs(1n);
      expect((await escrow.getBooking(1)).status).to.equal(2); // Accepted
    });

    it("host rejects a request", async () => {
      const { escrow, host } = await makeBooking();
      await expect(escrow.connect(host).rejectBooking(1)).to.emit(escrow, "BookingRejected").withArgs(1n);
      expect((await escrow.getBooking(1)).status).to.equal(3); // Rejected
    });

    it("non-host cannot accept", async () => {
      const { escrow, traveler, outsider } = await makeBooking();
      await expect(escrow.connect(traveler).acceptBooking(1)).to.be.revertedWith("not host");
      await expect(escrow.connect(outsider).acceptBooking(1)).to.be.revertedWith("not host");
    });

    it("cannot accept twice / cannot accept after rejected", async () => {
      const { escrow, host } = await makeBooking();
      await escrow.connect(host).acceptBooking(1);
      await expect(escrow.connect(host).acceptBooking(1)).to.be.revertedWith("not requestable");
    });
  });

  describe("fundBooking", () => {
    it("traveler funds an accepted booking", async () => {
      const { escrow, traveler, host, amount } = await makeBooking();
      await escrow.connect(host).acceptBooking(1);
      await expect(escrow.connect(traveler).fundBooking(1, { value: amount })).to.emit(
        escrow,
        "BookingFunded"
      );
      const b = await escrow.getBooking(1);
      expect(b.status).to.equal(4); // Funded
      expect(b.reviewDeadline).to.be.greaterThan(b.endDate);
      expect(await ethers.provider.getBalance(await escrow.getAddress())).to.equal(amount);
    });

    it("only traveler can fund", async () => {
      const { escrow, host, outsider, amount } = await makeBooking();
      await escrow.connect(host).acceptBooking(1);
      await expect(
        escrow.connect(outsider).fundBooking(1, { value: amount })
      ).to.be.revertedWith("not traveler");
      await expect(
        escrow.connect(host).fundBooking(1, { value: amount })
      ).to.be.revertedWith("not traveler");
    });

    it("must match amount exactly", async () => {
      const { escrow, traveler, host, amount } = await makeBooking();
      await escrow.connect(host).acceptBooking(1);
      await expect(
        escrow.connect(traveler).fundBooking(1, { value: amount - 1n })
      ).to.be.revertedWith("amount mismatch");
      await expect(
        escrow.connect(traveler).fundBooking(1, { value: amount + 1n })
      ).to.be.revertedWith("amount mismatch");
    });

    it("cannot fund a non-accepted booking", async () => {
      const { escrow, traveler, amount } = await makeBooking();
      await expect(
        escrow.connect(traveler).fundBooking(1, { value: amount })
      ).to.be.revertedWith("not accepted");
    });
  });

  describe("submitReview", () => {
    async function setupFunded() {
      const ctx = await makeBooking();
      await ctx.escrow.connect(ctx.host).acceptBooking(1);
      await ctx.escrow.connect(ctx.traveler).fundBooking(1, { value: ctx.amount });
      return ctx;
    }

    it("rejects review before stay ends", async () => {
      const { escrow, traveler } = await setupFunded();
      await expect(
        escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW)
      ).to.be.revertedWith("stay not ended");
    });

    it("each side can review once", async () => {
      const { escrow, traveler, host, endDate } = await setupFunded();
      await time.increaseTo(endDate + 1);

      await expect(escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW))
        .to.emit(escrow, "ReviewSubmitted")
        .withArgs(1n, await traveler.getAddress(), TRAVELER_REVIEW);

      await expect(
        escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW)
      ).to.be.revertedWith("already reviewed");

      await expect(escrow.connect(host).submitReview(1, HOST_REVIEW))
        .to.emit(escrow, "ReviewSubmitted")
        .withArgs(1n, await host.getAddress(), HOST_REVIEW);

      await expect(
        escrow.connect(host).submitReview(1, HOST_REVIEW)
      ).to.be.revertedWith("already reviewed");
    });

    it("only traveler or host can review", async () => {
      const { escrow, outsider, endDate } = await setupFunded();
      await time.increaseTo(endDate + 1);
      await expect(
        escrow.connect(outsider).submitReview(1, TRAVELER_REVIEW)
      ).to.be.revertedWith("not party");
    });

    it("rejects empty review hash", async () => {
      const { escrow, traveler, endDate } = await setupFunded();
      await time.increaseTo(endDate + 1);
      await expect(
        escrow.connect(traveler).submitReview(1, ethers.ZeroHash)
      ).to.be.revertedWith("empty review");
    });
  });

  describe("releaseFunds", () => {
    async function setupFundedAndEnded() {
      const ctx = await makeBooking();
      await ctx.escrow.connect(ctx.host).acceptBooking(1);
      await ctx.escrow.connect(ctx.traveler).fundBooking(1, { value: ctx.amount });
      return ctx;
    }

    it("cannot release before reviews exist", async () => {
      const { escrow } = await setupFundedAndEnded();
      await expect(escrow.releaseFunds(1)).to.be.revertedWith("reviews missing");
    });

    it("cannot release with only one review", async () => {
      const { escrow, traveler, endDate } = await setupFundedAndEnded();
      await time.increaseTo(endDate + 1);
      await escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW);
      await expect(escrow.releaseFunds(1)).to.be.revertedWith("reviews missing");
    });

    it("releases when both reviews exist (anyone can call) and pays host", async () => {
      const { escrow, traveler, host, outsider, endDate, amount } = await setupFundedAndEnded();
      await time.increaseTo(endDate + 1);
      await escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW);
      await escrow.connect(host).submitReview(1, HOST_REVIEW);

      const before = await ethers.provider.getBalance(await host.getAddress());
      await expect(escrow.connect(outsider).releaseFunds(1))
        .to.emit(escrow, "FundsReleased")
        .withArgs(1n, await host.getAddress(), amount, 0n);
      const after = await ethers.provider.getBalance(await host.getAddress());

      expect(after - before).to.equal(amount);
      expect((await escrow.getBooking(1)).status).to.equal(5); // Released
    });

    it("cannot release twice", async () => {
      const { escrow, traveler, host, endDate } = await setupFundedAndEnded();
      await time.increaseTo(endDate + 1);
      await escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW);
      await escrow.connect(host).submitReview(1, HOST_REVIEW);
      await escrow.releaseFunds(1);
      await expect(escrow.releaseFunds(1)).to.be.revertedWith("not funded");
    });
  });

  describe("refund", () => {
    async function setupFundedAndEnded() {
      const ctx = await makeBooking();
      await ctx.escrow.connect(ctx.host).acceptBooking(1);
      await ctx.escrow.connect(ctx.traveler).fundBooking(1, { value: ctx.amount });
      return ctx;
    }

    it("cannot refund while review window is open", async () => {
      const { escrow, endDate } = await setupFundedAndEnded();
      await time.increaseTo(endDate + 1);
      await expect(escrow.refund(1)).to.be.revertedWith("window open");
    });

    it("anyone can refund traveler after window expires without both reviews", async () => {
      const { escrow, traveler, outsider, endDate, amount } = await setupFundedAndEnded();
      await time.increaseTo(endDate + REVIEW_WINDOW + 1);

      const before = await ethers.provider.getBalance(await traveler.getAddress());
      const tx = await escrow.connect(outsider).refund(1);
      await expect(tx)
        .to.emit(escrow, "BookingRefunded")
        .withArgs(1n, await traveler.getAddress(), amount);
      const after = await ethers.provider.getBalance(await traveler.getAddress());

      expect(after - before).to.equal(amount);
      expect((await escrow.getBooking(1)).status).to.equal(6); // Refunded
    });

    it("refund still possible with one review (until both submitted)", async () => {
      const { escrow, traveler, endDate } = await setupFundedAndEnded();
      await time.increaseTo(endDate + 1);
      await escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW);
      await time.increaseTo(endDate + REVIEW_WINDOW + 1);
      await expect(escrow.refund(1)).to.emit(escrow, "BookingRefunded");
    });

    it("cannot refund when both reviews exist", async () => {
      const { escrow, traveler, host, endDate } = await setupFundedAndEnded();
      await time.increaseTo(endDate + 1);
      await escrow.connect(traveler).submitReview(1, TRAVELER_REVIEW);
      await escrow.connect(host).submitReview(1, HOST_REVIEW);
      await time.increaseTo(endDate + REVIEW_WINDOW + 1);
      await expect(escrow.refund(1)).to.be.revertedWith("both reviewed");
    });

    it("cannot refund twice", async () => {
      const { escrow, endDate } = await setupFundedAndEnded();
      await time.increaseTo(endDate + REVIEW_WINDOW + 1);
      await escrow.refund(1);
      await expect(escrow.refund(1)).to.be.revertedWith("not funded");
    });
  });

  describe("constructor guards", () => {
    it("rejects bad fee/window", async () => {
      const F = await ethers.getContractFactory("EscrowStay");
      await expect(F.deploy(0, 0, ethers.ZeroAddress)).to.be.revertedWith("bad window");
      await expect(F.deploy(REVIEW_WINDOW, 1001, ethers.ZeroAddress)).to.be.revertedWith(
        "fee too high"
      );
      await expect(F.deploy(REVIEW_WINDOW, 100, ethers.ZeroAddress)).to.be.revertedWith(
        "fee recipient"
      );
    });
  });
});
