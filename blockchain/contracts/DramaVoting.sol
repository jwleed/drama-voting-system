// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract DramaVoting {

    address public owner;
    uint256 public registeredDramaCount;

    struct Drama {
        uint256 id;
        uint256 ratingSum;   // 별점 합계
        uint256 ratingCount; // 평가 참여자 수
        bool active;
    }

    mapping(uint256 => Drama) public dramas;
    mapping(uint256 => bool) public isRegistered;
    // 드라마 ID → 평가자 주소 → 별점(1~10, 0.5점 단위). 0 = 미평가
    mapping(uint256 => mapping(address => uint8)) public starRating;

    event DramaRegistered(uint256 indexed dramaId);
    event RatingSubmitted(address indexed rater, uint256 indexed dramaId, uint8 rating);
    event DramaActiveChanged(uint256 indexed dramaId, bool active);

    modifier onlyOwner() {
        require(msg.sender == owner, "Not owner");
        _;
    }

    constructor() {
        owner = msg.sender;
    }

    function registerDrama(uint256 dramaId) external onlyOwner {
        require(!isRegistered[dramaId], "Already registered");
        isRegistered[dramaId] = true;
        dramas[dramaId] = Drama({ id: dramaId, ratingSum: 0, ratingCount: 0, active: true });
        registeredDramaCount++;
        emit DramaRegistered(dramaId);
    }

    function rateDrama(uint256 dramaId, uint8 rating) external {
        require(isRegistered[dramaId], "Drama not found");
        require(dramas[dramaId].active, "Drama not active");
        require(starRating[dramaId][msg.sender] == 0, "Already rated");
        require(rating >= 1 && rating <= 10, "Invalid rating");
        starRating[dramaId][msg.sender] = rating;
        dramas[dramaId].ratingSum += rating;
        dramas[dramaId].ratingCount++;
        emit RatingSubmitted(msg.sender, dramaId, rating);
    }

    function setDramaActive(uint256 dramaId, bool active) external onlyOwner {
        require(isRegistered[dramaId], "Drama not found");
        dramas[dramaId].active = active;
        emit DramaActiveChanged(dramaId, active);
    }

    function getDramaStats(uint256 dramaId) external view returns (uint256 ratingSum, uint256 ratingCount) {
        Drama storage d = dramas[dramaId];
        return (d.ratingSum, d.ratingCount);
    }

    function getUserRating(uint256 dramaId, address user) external view returns (uint8) {
        return starRating[dramaId][user];
    }
}
