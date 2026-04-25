// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title EscrowStay
/// @notice Trust-minimized escrow for short-term stays paid in native MON.
/// @dev    Funds are held by the contract until both parties review or the
///         review window expires. There is no admin, no platform custody and
///         no path that traps funds.
contract EscrowStay {
    enum Status {
        None,       // 0 - not used (default)
        Requested,  // 1 - traveler created a request, host has not answered
        Accepted,   // 2 - host accepted; awaiting traveler funding
        Rejected,   // 3 - host rejected; terminal
        Funded,     // 4 - traveler funded; awaiting stay + reviews
        Released,   // 5 - terminal: funds sent to host
        Refunded    // 6 - terminal: funds returned to traveler
    }

    struct Booking {
        address traveler;
        address host;
        uint64 startDate;       // unix seconds
        uint64 endDate;         // unix seconds
        uint64 reviewDeadline;  // endDate + reviewWindow, set on funding
        uint256 amount;         // wei (MON has 18 decimals like ETH)
        bytes32 metadataHash;   // keccak256 of off-chain listing/booking JSON
        bytes32 travelerReviewHash;
        bytes32 hostReviewHash;
        Status status;
    }

    uint256 public nextBookingId = 1;
    uint256 public immutable reviewWindow;
    uint16 public immutable platformFeeBps;     // basis points, 0 in MVP
    address public immutable feeRecipient;      // address(0) when fee is 0

    mapping(uint256 => Booking) private _bookings;

    // Minimal reentrancy guard (no external dependencies for the demo).
    uint256 private constant _NOT_ENTERED = 1;
    uint256 private constant _ENTERED = 2;
    uint256 private _reentrancyStatus = _NOT_ENTERED;

    modifier nonReentrant() {
        require(_reentrancyStatus == _NOT_ENTERED, "Reentrant");
        _reentrancyStatus = _ENTERED;
        _;
        _reentrancyStatus = _NOT_ENTERED;
    }

    event BookingRequested(
        uint256 indexed id,
        address indexed traveler,
        address indexed host,
        uint64 startDate,
        uint64 endDate,
        uint256 amount,
        bytes32 metadataHash
    );
    event BookingAccepted(uint256 indexed id);
    event BookingRejected(uint256 indexed id);
    event BookingFunded(uint256 indexed id, uint256 amount, uint64 reviewDeadline);
    event ReviewSubmitted(uint256 indexed id, address indexed reviewer, bytes32 reviewHash);
    event FundsReleased(uint256 indexed id, address indexed host, uint256 payout, uint256 fee);
    event BookingRefunded(uint256 indexed id, address indexed traveler, uint256 amount);

    constructor(uint256 _reviewWindow, uint16 _platformFeeBps, address _feeRecipient) {
        require(_reviewWindow > 0 && _reviewWindow <= 60 days, "bad window");
        require(_platformFeeBps <= 1000, "fee too high"); // <= 10%
        if (_platformFeeBps > 0) {
            require(_feeRecipient != address(0), "fee recipient");
        }
        reviewWindow = _reviewWindow;
        platformFeeBps = _platformFeeBps;
        feeRecipient = _feeRecipient;
    }

    // ---------- views ----------

    function getBooking(uint256 id) external view returns (Booking memory) {
        return _bookings[id];
    }

    function isReviewWindowOpen(uint256 id) external view returns (bool) {
        Booking storage b = _bookings[id];
        if (b.status != Status.Funded) return false;
        return block.timestamp <= b.reviewDeadline;
    }

    // ---------- mutations ----------

    /// @notice Traveler creates a booking request to a host.
    function createBooking(
        address host,
        uint64 startDate,
        uint64 endDate,
        uint256 amount,
        bytes32 metadataHash
    ) external returns (uint256 id) {
        require(host != address(0), "host=0");
        require(host != msg.sender, "self booking");
        require(startDate >= block.timestamp, "start in past");
        require(endDate > startDate, "end<=start");
        require(amount > 0, "zero amount");

        id = nextBookingId++;
        _bookings[id] = Booking({
            traveler: msg.sender,
            host: host,
            startDate: startDate,
            endDate: endDate,
            reviewDeadline: 0,
            amount: amount,
            metadataHash: metadataHash,
            travelerReviewHash: bytes32(0),
            hostReviewHash: bytes32(0),
            status: Status.Requested
        });

        emit BookingRequested(id, msg.sender, host, startDate, endDate, amount, metadataHash);
    }

    /// @notice Host accepts a pending request.
    function acceptBooking(uint256 id) external {
        Booking storage b = _bookings[id];
        require(b.status == Status.Requested, "not requestable");
        require(msg.sender == b.host, "not host");
        b.status = Status.Accepted;
        emit BookingAccepted(id);
    }

    /// @notice Host rejects a pending request. Terminal state.
    function rejectBooking(uint256 id) external {
        Booking storage b = _bookings[id];
        require(b.status == Status.Requested, "not requestable");
        require(msg.sender == b.host, "not host");
        b.status = Status.Rejected;
        emit BookingRejected(id);
    }

    /// @notice Traveler funds an accepted booking with native MON.
    function fundBooking(uint256 id) external payable nonReentrant {
        Booking storage b = _bookings[id];
        require(b.status == Status.Accepted, "not accepted");
        require(msg.sender == b.traveler, "not traveler");
        require(msg.value == b.amount, "amount mismatch");

        b.status = Status.Funded;
        b.reviewDeadline = uint64(uint256(b.endDate) + reviewWindow);
        emit BookingFunded(id, msg.value, b.reviewDeadline);
    }

    /// @notice Either party submits their (off-chain) review hash after the stay ends.
    /// @dev    Each party can submit only once. reviewHash must be non-zero.
    function submitReview(uint256 id, bytes32 reviewHash) external {
        require(reviewHash != bytes32(0), "empty review");
        Booking storage b = _bookings[id];
        require(b.status == Status.Funded, "not funded");
        require(block.timestamp >= b.endDate, "stay not ended");

        if (msg.sender == b.traveler) {
            require(b.travelerReviewHash == bytes32(0), "already reviewed");
            b.travelerReviewHash = reviewHash;
        } else if (msg.sender == b.host) {
            require(b.hostReviewHash == bytes32(0), "already reviewed");
            b.hostReviewHash = reviewHash;
        } else {
            revert("not party");
        }

        emit ReviewSubmitted(id, msg.sender, reviewHash);
    }

    /// @notice Releases funds to the host once both reviews are on-chain.
    /// @dev    Anyone can call this; trustless trigger.
    function releaseFunds(uint256 id) external nonReentrant {
        Booking storage b = _bookings[id];
        require(b.status == Status.Funded, "not funded");
        require(
            b.travelerReviewHash != bytes32(0) && b.hostReviewHash != bytes32(0),
            "reviews missing"
        );

        b.status = Status.Released;
        uint256 amount = b.amount;
        uint256 fee = (amount * platformFeeBps) / 10000;
        uint256 payout = amount - fee;

        if (fee > 0) {
            (bool fs, ) = feeRecipient.call{value: fee}("");
            require(fs, "fee xfer");
        }
        (bool ok, ) = b.host.call{value: payout}("");
        require(ok, "host xfer");

        emit FundsReleased(id, b.host, payout, fee);
    }

    /// @notice Refunds traveler if the review window expires without both reviews.
    /// @dev    Anyone can call this; trustless trigger that prevents trapped funds.
    function refund(uint256 id) external nonReentrant {
        Booking storage b = _bookings[id];
        require(b.status == Status.Funded, "not funded");
        require(block.timestamp > b.reviewDeadline, "window open");
        require(
            b.travelerReviewHash == bytes32(0) || b.hostReviewHash == bytes32(0),
            "both reviewed"
        );

        b.status = Status.Refunded;
        uint256 amount = b.amount;

        (bool ok, ) = b.traveler.call{value: amount}("");
        require(ok, "refund xfer");

        emit BookingRefunded(id, b.traveler, amount);
    }
}
