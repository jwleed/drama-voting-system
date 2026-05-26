const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DramaVoting", function () {
  let dramaVoting;
  let owner;
  let user1;
  let user2;
  let nonOwner;

  beforeEach(async function () {
    [owner, user1, user2, nonOwner] = await ethers.getSigners();

    const DramaVoting = await ethers.getContractFactory("DramaVoting");
    dramaVoting = await DramaVoting.deploy();
    await dramaVoting.waitForDeployment();
  });

  // ──────────────────────────────────────────────
  // 배포 및 초기 상태 검증
  // ──────────────────────────────────────────────
  describe("배포 및 초기 상태", function () {
    it("owner가 배포자 주소로 설정되어야 한다", async function () {
      expect(await dramaVoting.owner()).to.equal(owner.address);
    });

    it("registeredDramaCount가 0으로 초기화되어야 한다", async function () {
      expect(await dramaVoting.registeredDramaCount()).to.equal(0);
    });
  });

  // ──────────────────────────────────────────────
  // registerDrama 함수 테스트
  // ──────────────────────────────────────────────
  describe("registerDrama", function () {
    it("owner가 드라마를 등록할 수 있어야 한다", async function () {
      await expect(dramaVoting.connect(owner).registerDrama(1))
        .to.emit(dramaVoting, "DramaRegistered")
        .withArgs(1);

      expect(await dramaVoting.isRegistered(1)).to.be.true;
      expect(await dramaVoting.registeredDramaCount()).to.equal(1);

      const drama = await dramaVoting.dramas(1);
      expect(drama.id).to.equal(1);
      expect(drama.ratingSum).to.equal(0);
      expect(drama.ratingCount).to.equal(0);
      expect(drama.active).to.be.true;
    });

    it("이중 등록 시 revert되어야 한다 (isRegistered 중복 차단)", async function () {
      await dramaVoting.connect(owner).registerDrama(1);
      await expect(
        dramaVoting.connect(owner).registerDrama(1)
      ).to.be.revertedWith("Already registered");
    });

    it("비-owner 주소가 registerDrama 호출 시 revert되어야 한다", async function () {
      await expect(
        dramaVoting.connect(nonOwner).registerDrama(1)
      ).to.be.revertedWith("Not owner");
    });

    it("여러 드라마를 순차적으로 등록할 수 있어야 한다", async function () {
      await dramaVoting.connect(owner).registerDrama(1);
      await dramaVoting.connect(owner).registerDrama(2);
      await dramaVoting.connect(owner).registerDrama(100);

      expect(await dramaVoting.registeredDramaCount()).to.equal(3);
      expect(await dramaVoting.isRegistered(1)).to.be.true;
      expect(await dramaVoting.isRegistered(2)).to.be.true;
      expect(await dramaVoting.isRegistered(100)).to.be.true;
    });
  });

  // ──────────────────────────────────────────────
  // rateDrama 함수 테스트
  // ──────────────────────────────────────────────
  describe("rateDrama", function () {
    beforeEach(async function () {
      await dramaVoting.connect(owner).registerDrama(1);
    });

    it("사용자가 유효한 별점(1~5)을 평가할 수 있어야 한다", async function () {
      await expect(dramaVoting.connect(user1).rateDrama(1, 4))
        .to.emit(dramaVoting, "RatingSubmitted")
        .withArgs(user1.address, 1, 4);

      const drama = await dramaVoting.dramas(1);
      expect(drama.ratingSum).to.equal(4);
      expect(drama.ratingCount).to.equal(1);

      expect(await dramaVoting.starRating(1, user1.address)).to.equal(4);
    });

    it("별점 1점부터 5점까지 모두 정상 처리되어야 한다", async function () {
      const signers = await ethers.getSigners();
      const voters = signers.slice(4, 9); // 5명 사용

      for (let i = 0; i < 5; i++) {
        await dramaVoting.connect(voters[i]).rateDrama(1, i + 1);
      }

      const drama = await dramaVoting.dramas(1);
      expect(drama.ratingSum).to.equal(1 + 2 + 3 + 4 + 5); // 15
      expect(drama.ratingCount).to.equal(5);
    });

    it("이중 평가 시 revert되어야 한다 (starRating 중복 차단)", async function () {
      await dramaVoting.connect(user1).rateDrama(1, 4);
      await expect(
        dramaVoting.connect(user1).rateDrama(1, 5)
      ).to.be.revertedWith("Already rated");
    });

    it("유효하지 않은 별점 0점 시 revert되어야 한다", async function () {
      await expect(
        dramaVoting.connect(user1).rateDrama(1, 0)
      ).to.be.revertedWith("Invalid rating");
    });

    it("유효하지 않은 별점 6점 시 revert되어야 한다", async function () {
      await expect(
        dramaVoting.connect(user1).rateDrama(1, 6)
      ).to.be.revertedWith("Invalid rating");
    });

    it("등록되지 않은 드라마 평가 시 revert되어야 한다", async function () {
      await expect(
        dramaVoting.connect(user1).rateDrama(999, 4)
      ).to.be.revertedWith("Drama not found");
    });

    it("비활성화된 드라마 평가 시 revert되어야 한다", async function () {
      await dramaVoting.connect(owner).setDramaActive(1, false);
      await expect(
        dramaVoting.connect(user1).rateDrama(1, 4)
      ).to.be.revertedWith("Drama not active");
    });

    it("여러 사용자가 같은 드라마를 평가하면 ratingSum이 올바르게 누적되어야 한다", async function () {
      await dramaVoting.connect(user1).rateDrama(1, 5);
      await dramaVoting.connect(user2).rateDrama(1, 3);

      const drama = await dramaVoting.dramas(1);
      expect(drama.ratingSum).to.equal(8);
      expect(drama.ratingCount).to.equal(2);
    });
  });

  // ──────────────────────────────────────────────
  // setDramaActive 함수 테스트
  // ──────────────────────────────────────────────
  describe("setDramaActive", function () {
    beforeEach(async function () {
      await dramaVoting.connect(owner).registerDrama(1);
    });

    it("owner가 드라마를 비활성화할 수 있어야 한다", async function () {
      await expect(dramaVoting.connect(owner).setDramaActive(1, false))
        .to.emit(dramaVoting, "DramaActiveChanged")
        .withArgs(1, false);

      const drama = await dramaVoting.dramas(1);
      expect(drama.active).to.be.false;
    });

    it("owner가 드라마를 재활성화할 수 있어야 한다", async function () {
      await dramaVoting.connect(owner).setDramaActive(1, false);
      await expect(dramaVoting.connect(owner).setDramaActive(1, true))
        .to.emit(dramaVoting, "DramaActiveChanged")
        .withArgs(1, true);

      const drama = await dramaVoting.dramas(1);
      expect(drama.active).to.be.true;
    });

    it("비-owner 주소가 setDramaActive 호출 시 revert되어야 한다", async function () {
      await expect(
        dramaVoting.connect(nonOwner).setDramaActive(1, false)
      ).to.be.revertedWith("Not owner");
    });

    it("등록되지 않은 드라마 비활성화 시 revert되어야 한다", async function () {
      await expect(
        dramaVoting.connect(owner).setDramaActive(999, false)
      ).to.be.revertedWith("Drama not found");
    });

    it("비활성화 후 재활성화해도 starRating은 초기화되지 않아야 한다", async function () {
      await dramaVoting.connect(user1).rateDrama(1, 5);
      await dramaVoting.connect(owner).setDramaActive(1, false);
      await dramaVoting.connect(owner).setDramaActive(1, true);

      // 이미 평가한 사용자는 재평가 불가
      await expect(
        dramaVoting.connect(user1).rateDrama(1, 3)
      ).to.be.revertedWith("Already rated");

      // 별점 기록 유지
      expect(await dramaVoting.starRating(1, user1.address)).to.equal(5);
    });
  });

  // ──────────────────────────────────────────────
  // getDramaStats view 함수 테스트
  // ──────────────────────────────────────────────
  describe("getDramaStats", function () {
    it("등록 직후 ratingSum=0, ratingCount=0이어야 한다", async function () {
      await dramaVoting.connect(owner).registerDrama(1);
      const [ratingSum, ratingCount] = await dramaVoting.getDramaStats(1);
      expect(ratingSum).to.equal(0);
      expect(ratingCount).to.equal(0);
    });

    it("평가 후 올바른 ratingSum, ratingCount를 반환해야 한다", async function () {
      await dramaVoting.connect(owner).registerDrama(1);
      await dramaVoting.connect(user1).rateDrama(1, 4);
      await dramaVoting.connect(user2).rateDrama(1, 2);

      const [ratingSum, ratingCount] = await dramaVoting.getDramaStats(1);
      expect(ratingSum).to.equal(6);
      expect(ratingCount).to.equal(2);
    });
  });

  // ──────────────────────────────────────────────
  // getUserRating view 함수 테스트
  // ──────────────────────────────────────────────
  describe("getUserRating", function () {
    beforeEach(async function () {
      await dramaVoting.connect(owner).registerDrama(1);
    });

    it("미평가 사용자의 getUserRating은 0이어야 한다", async function () {
      const rating = await dramaVoting.getUserRating(1, user1.address);
      expect(rating).to.equal(0);
    });

    it("평가 후 getUserRating이 제출한 별점을 반환해야 한다", async function () {
      await dramaVoting.connect(user1).rateDrama(1, 3);
      const rating = await dramaVoting.getUserRating(1, user1.address);
      expect(rating).to.equal(3);
    });
  });

  // ──────────────────────────────────────────────
  // owner() getter 테스트
  // ──────────────────────────────────────────────
  describe("owner() view 함수", function () {
    it("owner()가 배포자 주소를 반환해야 한다", async function () {
      expect(await dramaVoting.owner()).to.equal(owner.address);
    });
  });

  // ──────────────────────────────────────────────
  // 통합 시나리오 테스트
  // ──────────────────────────────────────────────
  describe("통합 시나리오", function () {
    it("전체 평가 플로우: 등록 → 다수 평가 → 통계 조회", async function () {
      // 드라마 등록
      await dramaVoting.connect(owner).registerDrama(1);
      expect(await dramaVoting.registeredDramaCount()).to.equal(1);

      // 3명 평가 (5, 4, 3점)
      await dramaVoting.connect(user1).rateDrama(1, 5);
      await dramaVoting.connect(user2).rateDrama(1, 4);

      const signers = await ethers.getSigners();
      await dramaVoting.connect(signers[4]).rateDrama(1, 3);

      // 통계 검증
      const [ratingSum, ratingCount] = await dramaVoting.getDramaStats(1);
      expect(ratingSum).to.equal(12); // 5+4+3
      expect(ratingCount).to.equal(3);

      // 평균 = 4.0 (계산은 백엔드에서)
      expect(Number(ratingSum) / Number(ratingCount)).to.equal(4);
    });

    it("비활성화 시 신규 평가 차단, 재활성화 시 미평가자 평가 가능", async function () {
      await dramaVoting.connect(owner).registerDrama(1);
      await dramaVoting.connect(user1).rateDrama(1, 5); // user1 평가

      // 비활성화
      await dramaVoting.connect(owner).setDramaActive(1, false);

      // user2는 비활성화 후 평가 불가
      await expect(
        dramaVoting.connect(user2).rateDrama(1, 4)
      ).to.be.revertedWith("Drama not active");

      // 재활성화
      await dramaVoting.connect(owner).setDramaActive(1, true);

      // user2는 재활성화 후 평가 가능
      await dramaVoting.connect(user2).rateDrama(1, 4);

      // user1은 재활성화 후에도 재평가 불가 (starRating 유지)
      await expect(
        dramaVoting.connect(user1).rateDrama(1, 3)
      ).to.be.revertedWith("Already rated");

      const [ratingSum, ratingCount] = await dramaVoting.getDramaStats(1);
      expect(ratingSum).to.equal(9); // 5+4
      expect(ratingCount).to.equal(2);
    });
  });
});
