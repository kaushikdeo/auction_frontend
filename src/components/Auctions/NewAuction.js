import React, { useEffect, useMemo, useState } from "react";
import './newAuction.scss'
import './teamsImportSummaryModal.scss'
import { 
  Form, 
  Input, 
  Space, 
  Table, 
  Tag, 
  Select,
  Button, 
  Steps,
  Tooltip,
  DatePicker,
  DatePickerProps,
  Dropdown,
  Switch,
  Alert,
  List,
  Checkbox,
  Modal,
 } from "antd";
 import Dropzone from 'react-dropzone'
import { InfoCircleOutlined, LoadingOutlined, SmileOutlined, SolutionOutlined, UserOutlined, TeamOutlined, BarsOutlined, DownOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useLazyQuery } from "@apollo/client";
import { Link, useNavigate } from "react-router-dom";
import { saveAs } from "file-saver";
import { toast } from "react-toastify";
import { ADD_NEW_AUCTION } from "../../graphql/mutations/auctionMutations";
import { GET_LOGGED_IN_USER, SEARCH_USERS_BY_EMAIL } from "../../graphql/queries/userQueries";
import AddPlayers from "./AddPlayers";
import UserProfileUploadWidget from "../UtilityComponents/UserProfileUploadWidget";
import { useAuthContext } from "../../hooks/useAuthContext";
import { parseTeamsExcel, downloadTeamsExcelTemplate } from "../../utils/parseTeamsExcel";
import { parsePlayersExcel, downloadPlayersExcelTemplate } from "../../utils/parsePlayersExcel";
import AuctioneerLayout from "../Dashbaord/AuctioneerLayout";
import { validateNewAuctionCreate } from "../../utils/newAuctionValidation";
import {
  computeAuctionPreview,
  isTeamWalletOverrideProvided,
  resolveEffectiveMaxPlayersPerTeam,
} from "../../utils/auctionRulesPreview";
import { convertNumbers } from "../../utils/utility";
import {
  getRosterBucketLabel,
  isUserInConnectionBucket,
  isUserInPlayerPoolFilter,
  normalizeConnectionBuckets,
} from "../../utils/connectionBucketUtils";

const STEP_SUBTITLES = ["Basic details", "Teams", "Players", "Summary & rules"];

const NewAuction = () => {
  const { user, dispatch } = useAuthContext();

  const items = [
    {
      key: '1',
      label: (
        <a target="_blank" rel="noopener noreferrer" href="https://www.antgroup.com">
          1st menu item
        </a>
      ),
    },
    {
      key: '2',
      label: (
        <a target="_blank" rel="noopener noreferrer" href="https://www.aliyun.com">
          2nd menu item
        </a>
      ),
    },
    {
      key: '3',
      label: (
        <a target="_blank" rel="noopener noreferrer" href="https://www.luohanacademy.com">
          3rd menu item
        </a>
      ),
    },
  ];
  const tableColumnsInit = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (text) => <a>{text}</a>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Select Bucket",
      key: "selectBucket",
      dataIndex: "selectBucket",
      render: (_, { tags }) => (
        <>
          {tags.map((tag) => {
            let color = tag.length > 5 ? "geekblue" : "green";
            if (tag === "loser") {
              color = "volcano";
            }
            return (
                <Dropdown menu={{ items }} placement="bottom" arrow={{ pointAtCenter: true }}>
                  <Button>bottom</Button>
                </Dropdown>
            );
          })}
        </>
      ),
    },
    {
      title: "Action",
      key: "action",
      render: (_, record) => (
        <Space size="middle">
          <a onClick={() => addToBucket(record)}>Add</a>
        </Space>
      ),
    },
  ];
  const tableColumnsAuc = [
    {
      title: "Name",
      dataIndex: "name",
      key: "name",
      render: (text) => <a>{text}</a>,
    },
    {
      title: "Email",
      dataIndex: "email",
      key: "email",
    },
    {
      title: "Tags",
      key: "tags",
      dataIndex: "tags",
      render: (_, { tags }) => (
        <>
          {tags.map((tag) => {
            let color = tag.length > 5 ? "geekblue" : "green";
            if (tag === "loser") {
              color = "volcano";
            }
            return (
              <Tag color={color} key={tag}>
                {tag.toUpperCase()}
              </Tag>
            );
          })}
        </>
      ),
    },
    {
      title: "Action",
      key: "action",
      render: (_, record) => (
        <Space size="middle">
          <a onClick={() => removeFromBucket(record)}>Remove</a>
        </Space>
      ),
    },
    {
      title: "Profile Image",
      dataIndex: "profileImage",
      key: "profileImage",
      render: (theImageURL, record) => {
        if (theImageURL) {
          return <img style={{alignSelf: "center"}} alt={theImageURL} src={theImageURL} width={50} height={50} />
        } else {
          return <UserProfileUploadWidget inputUser = {record} width={50} height={50}/>
        }
    },
    },
  ];
  const navigate = useNavigate();
  const [addNewAuction, { data, loading, error }] =
    useMutation(ADD_NEW_AUCTION);
  const [searchUsers] = useLazyQuery(SEARCH_USERS_BY_EMAIL);
  const {
    data: loggedInUserData,
    loading: loggedInUserLoading,
    error: loggedInUserError,
    refetch
  } = useQuery(GET_LOGGED_IN_USER);
  const [auctionName, setAuctionName] = useState("");
  const [menuProps, setMenuProps] = useState([])
  const [currentSelection, setCurrentSelection] = useState("");
  const [bucketWalletBalance, setBucketWalletBalance] = useState(null);
  const [walletBalanceDifference, setWalletBalanceDifference] = useState(null);
  const [sportsName, setSportsName] = useState("");
  const [numberOfTeams, setNumberOfTeams] = useState(0);
  const [startDateTime, setStartDateTime] = useState(null);
  const [endDateTime, setEndDateTime] = useState(null);
  const [venueName, setVenueName] = useState("");
  const [minimumBid, setMinimumBid] = useState(null);
  const [stepPrice, setStepPrice] = useState(null);
  const [shouldShowStats, setShouldShowStats] = useState(true)
  const [teams, setTeams] = useState([]);
  const [teamName, setTeamName] = useState("");
  const [teamCaptain, setTeamCaptain] = useState({
    firstName: "",
    lastName: "",
    userId: ""
  })
  const [teamViceCaptain, setViceTeamCaptain] = useState({
    firstName: "",
    lastName: "",
    userId: ""
  })
  const [teamDescription, setTeamDescription] = useState("");

  const [currentStep, setCurrentStep] = useState(0);
  const [stepsVertical, setStepsVertical] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 768px)').matches
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 768px)');
    const onChange = () => setStepsVertical(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [playerBucket, setPlayerBucket] = useState([]);
  const [buckets, setBuckets] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [excelUploading, setExcelUploading] = useState(false);
  const [playersExcelUploading, setPlayersExcelUploading] = useState(false);
  const [maxPlayersPerTeam, setMaxPlayersPerTeam] = useState("");
  const [enforceCaptainPlayerPool, setEnforceCaptainPlayerPool] = useState(false);
  const [captainPlayerPoolFilter, setCaptainPlayerPoolFilter] = useState("ALL");
  const [teamsImportSummary, setTeamsImportSummary] = useState(null);

  const handleMenuClick = (e) => {
    setCurrentSelection(e);
  };

  const onChangeStart = (value,dateString) => {
    setStartDateTime(dateString)
  };

  const onChangeEnd = (value,dateString) => {
    setEndDateTime(dateString)
  };

  const onStepChange = (value) => {
    setCurrentStep(value);
  };

  const refetchConnections = () => {
    refetch();
  }

  const rosterBucket = getRosterBucketLabel(buckets);
  const connectionsList = loggedInUser?.connections ?? [];

  const rosterBucketOptions = useMemo(() => {
    const me = loggedInUser || loggedInUserData?.getMe;
    const names = new Set();
    (me?.connectionBuckets || []).forEach((b) => {
      if (b) names.add(b);
    });
    (me?.connections || []).forEach((entry) => {
      normalizeConnectionBuckets(entry?.connectionBucket).forEach((b) => {
        if (b && b !== "ALL") names.add(b);
      });
    });
    return [...names].sort().map((value) => ({ value, label: value }));
  }, [loggedInUser, loggedInUserData]);

  const validateCaptainForTeam = (userId, label) => {
    if (!rosterBucket) {
      return "Set Default connection bucket on Basic details (step 1) before adding captains.";
    }
    if (!isUserInConnectionBucket(connectionsList, userId, rosterBucket)) {
      return `Captain "${label}" must be in your connections with bucket "${rosterBucket}".`;
    }
    if (enforceCaptainPlayerPool) {
      const poolLabel =
        captainPlayerPoolFilter === "ALL"
          ? "connection pool (any bucket)"
          : `player pool bucket "${captainPlayerPoolFilter}"`;
      if (!isUserInPlayerPoolFilter(connectionsList, userId, captainPlayerPoolFilter)) {
        return `Captain "${label}" must be in ${poolLabel}.`;
      }
    }
    return null;
  };

  const captainPlayerPoolFilterOptions = menuProps.length
    ? menuProps
    : [{ value: "ALL", label: "ALL" }];

  const addNewTeam = () => {
    if (!teamName?.trim()) {
      toast.error("Team name is required.");
      return;
    }
    if (!teamCaptain?.userId) {
      toast.error("Select a resolved team captain.");
      return;
    }
    const captainErr = validateCaptainForTeam(
      teamCaptain.userId,
      `${teamCaptain.firstName} ${teamCaptain.lastName}`.trim()
    );
    if (captainErr) {
      toast.error(captainErr);
      return;
    }
    if (teams.some((t) => t.teamCaptainUserId === teamCaptain.userId)) {
      toast.error("This captain is already assigned to another team.");
      return;
    }
    let initTeams = [...teams];
    let newTeam = {
      key: `${teamName}-${teamCaptain.userId}-${initTeams.length}`,
      teamName,
      teamCaptain: `${teamCaptain.firstName} ${teamCaptain.lastName}`,
      teamCaptainUserId: teamCaptain.userId,
      teamDescription,
      initialWalletBalance: "",
    }
    initTeams.push(newTeam);
    setTeamName("")
    setTeamCaptain({ firstName: "", lastName: "", userId: "" })
    setTeams(initTeams);
    setTeamDescription("");
    setSearchInput("");
  }

  const updateTeamInitialWallet = (teamKey, value) => {
    setTeams((prev) =>
      prev.map((t) =>
        t.key === teamKey ? { ...t, initialWalletBalance: value } : t
      )
    );
  };

  const teamsTableColumns = useMemo(
    () => [
      {
        title: "Team Name",
        dataIndex: "teamName",
        key: "teamName",
        render: (text) => <a>{text}</a>,
      },
      {
        title: "Team Captain",
        dataIndex: "teamCaptain",
        key: "teamCaptain",
      },
      {
        title: "Team Description",
        dataIndex: "teamDescription",
        key: "teamDescription",
      },
      {
        title: "Initial Wallet",
        key: "initialWalletBalance",
        render: (_, record) => (
          <Input
            className="inputStyles team-wallet-override-input"
            type="number"
            placeholder="Default"
            value={record.initialWalletBalance ?? ""}
            onChange={(e) =>
              updateTeamInitialWallet(record.key, e.target.value)
            }
            suffix={
              <Tooltip title="Optional. Leave blank to use auction Initial Wallet Balance from step 1.">
                <InfoCircleOutlined className="icon-suffix" />
              </Tooltip>
            }
          />
        ),
      },
    ],
    []
  );

  const resolveCaptain = async (identifier) => {
    const value = (identifier || "").trim();
    if (!value) return null;

    const connectionUsers = (loggedInUser?.connections || [])
      .map((conn) => conn?.user)
      .filter(Boolean);

    const matchByEmail = (users, email) =>
      users.find((user) => user?.email?.toLowerCase() === email);

    const matchByName = (users, name) =>
      users.filter(
        (user) =>
          `${user?.firstName || ""} ${user?.lastName || ""}`.trim().toLowerCase() === name
      );

    if (value.includes("@")) {
      const email = value.toLowerCase();
      const fromConnections = matchByEmail(connectionUsers, email);
      if (fromConnections) return fromConnections;

      const result = await searchUsers({ variables: { email: value } });
      return matchByEmail(result?.data?.searchUsers || [], email) || null;
    }

    const name = value.toLowerCase();
    const connectionMatches = matchByName(connectionUsers, name);
    if (connectionMatches.length === 1) return connectionMatches[0];
    if (connectionMatches.length > 1) return null;

    const result = await searchUsers({ variables: { email: value } });
    const searchMatches = matchByName(result?.data?.searchUsers || [], name);
    return searchMatches.length === 1 ? searchMatches[0] : null;
  };

  const handleDownloadTeamsTemplate = async () => {
    try {
      const buffer = await downloadTeamsExcelTemplate();
      saveAs(
        new Blob([buffer], {
          type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        }),
        "teams-template.xlsx"
      );
    } catch (err) {
      toast.error("Failed to download the teams template.");
    }
  };

  const handleTeamsExcelUpload = async (file) => {
    if (!file) return;
    const fileName = file.name?.toLowerCase() || "";
    if (!fileName.endsWith(".xlsx")) {
      toast.error("Upload an .xlsx Excel file.");
      return;
    }

    setExcelUploading(true);
    try {
      if (!rosterBucket) {
        setTeamsImportSummary({
          validEntries: 0,
          invalidEntries: 1,
          importCommitted: false,
          invalidRows: [
            {
              key: "config",
              row: "—",
              teamName: "",
              captain: "",
              reasons:
                "Set Default connection bucket on Basic details (step 1) before uploading teams.",
            },
          ],
          addedTeams: [],
        });
        return;
      }

      const rows = await parseTeamsExcel(file);
      const nextTeams = [...teams];
      const usedNames = new Set(nextTeams.map((team) => team.teamName.trim().toLowerCase()));
      const usedCaptains = new Set(nextTeams.map((team) => team.teamCaptainUserId));
      const invalidRows = [];
      const addedTeams = [];

      const pushInvalid = (row, teamName, captain, reasons) => {
        invalidRows.push({
          key: `invalid-${row}-${invalidRows.length}`,
          row,
          teamName: teamName || "—",
          captain: captain || "—",
          reasons,
        });
      };

      for (const row of rows) {
        if (!row.teamName || !row.captain) {
          pushInvalid(
            row.rowNumber,
            row.teamName,
            row.captain,
            "Team Name and Team Captain Email are required."
          );
          continue;
        }

        const nameKey = row.teamName.toLowerCase();
        if (usedNames.has(nameKey)) {
          pushInvalid(row.rowNumber, row.teamName, row.captain, `Team "${row.teamName}" already exists.`);
          continue;
        }

        const captainUser = await resolveCaptain(row.captain);
        if (!captainUser?.userId) {
          pushInvalid(row.rowNumber, row.teamName, row.captain, `Captain "${row.captain}" was not found.`);
          continue;
        }

        const captainErr = validateCaptainForTeam(captainUser.userId, row.captain);
        if (captainErr) {
          pushInvalid(row.rowNumber, row.teamName, row.captain, captainErr);
          continue;
        }

        if (usedCaptains.has(captainUser.userId)) {
          pushInvalid(
            row.rowNumber,
            row.teamName,
            row.captain,
            `Captain "${row.captain}" is already assigned to another team.`
          );
          continue;
        }

        let teamWalletOverride = "";
        if (isTeamWalletOverrideProvided(row.initialWalletBalance)) {
          const parsedWallet = Number(row.initialWalletBalance);
          if (Number.isNaN(parsedWallet) || parsedWallet <= 0) {
            pushInvalid(
              row.rowNumber,
              row.teamName,
              row.captain,
              "Initial wallet must be greater than zero when set."
            );
            continue;
          }
          teamWalletOverride = String(parsedWallet);
        }

        nextTeams.push({
          key: `${row.teamName}-${captainUser.userId}-${nextTeams.length}`,
          teamName: row.teamName,
          teamCaptain: `${captainUser.firstName} ${captainUser.lastName}`,
          teamCaptainUserId: captainUser.userId,
          teamDescription: row.teamDescription,
          initialWalletBalance: teamWalletOverride,
        });
        addedTeams.push({
          key: `added-${row.rowNumber}`,
          row: row.rowNumber,
          teamName: row.teamName,
          captain: row.captain,
          captainName: `${captainUser.firstName} ${captainUser.lastName}`,
        });
        usedNames.add(nameKey);
        usedCaptains.add(captainUser.userId);
      }

      const addedCount = addedTeams.length;
      setTeams(nextTeams);
      setTeamsImportSummary({
        validEntries: addedCount,
        invalidEntries: invalidRows.length,
        importCommitted: addedCount > 0,
        addedTeams,
        invalidRows,
        totalRows: rows.length,
      });

      if (addedCount && invalidRows.length === 0) {
        toast.success(`${addedCount} team${addedCount === 1 ? "" : "s"} added from Excel.`);
      } else if (addedCount) {
        toast.info(`${addedCount} team(s) added. See import summary for skipped rows.`);
      }
    } catch (err) {
      toast.error(err?.message || "Failed to read the Excel file.");
    } finally {
      setExcelUploading(false);
    }
  };

  const connectionUserToRow = (connUser, index) => ({
    key: index + 1,
    userId: connUser.userId,
    name: `${connUser.firstName} ${connUser.lastName}`,
    email: connUser.email,
    tags: connUser.role,
    profileImage: connUser.imageUrl,
  });

  const resolvePlayerByEmail = async (email) => {
    const normalized = (email || "").trim().toLowerCase();
    if (!normalized) return null;
    const connectionUsers = (loggedInUser?.connections || [])
      .map((conn) => conn?.user)
      .filter(Boolean);
    const fromConnections = connectionUsers.find((u) => u?.email?.toLowerCase() === normalized);
    if (fromConnections) return fromConnections;
    const result = await searchUsers({ variables: { email: normalized } });
    return (result?.data?.searchUsers || []).find((u) => u?.email?.toLowerCase() === normalized) || null;
  };

  const handleDownloadPlayersTemplate = async () => {
    try {
      const blob = await downloadPlayersExcelTemplate();
      saveAs(blob, "players-auction-template.xlsx");
    } catch {
      toast.error("Failed to download the players template.");
    }
  };

  const handlePlayersExcelUpload = async (file) => {
    if (!file) return;
    const fileName = file.name?.toLowerCase() || "";
    if (!fileName.endsWith(".xlsx")) {
      toast.error("Upload an .xlsx Excel file.");
      return;
    }
    setPlayersExcelUploading(true);
    try {
      const rows = await parsePlayersExcel(file);
      const nextBucket = [...playerBucket];
      const inBucket = new Set(nextBucket.map((p) => p.userId));
      const skipped = [];
      let added = 0;

      for (const row of rows) {
        const playerUser = await resolvePlayerByEmail(row.email);
        if (!playerUser?.userId) {
          skipped.push(`Row ${row.rowNumber}: "${row.email}" not found in connections.`);
          continue;
        }
        if (inBucket.has(playerUser.userId)) {
          skipped.push(`Row ${row.rowNumber}: "${row.email}" is already in the auction list.`);
          continue;
        }
        nextBucket.push(connectionUserToRow(playerUser, nextBucket.length + 1));
        inBucket.add(playerUser.userId);
        added += 1;
      }

      setPlayerBucket(nextBucket);
      if (added) toast.success(`${added} player${added === 1 ? "" : "s"} added from Excel.`);
      if (skipped.length) toast.warning(skipped.slice(0, 3).join(" "));
      if (!added && !skipped.length) toast.warning("No players were added from the Excel file.");
    } catch (err) {
      toast.error(err?.message || "Failed to read the Excel file.");
    } finally {
      setPlayersExcelUploading(false);
    }
  };

   
  const onOkStart = (value) => {
    console.log('onOk: ', value);
  };

  const onOkEnd = (value) => {
    console.log('onOk: ', value);
  };

  const addToBucket = (rec) => {
    let initialPlayerBucket = [...playerBucket];
    let initialSelectedUsers = [...selectedUsers];
    initialPlayerBucket.push(rec);
    setPlayerBucket(initialPlayerBucket);
    let ans = initialSelectedUsers.filter(us => us.userId !== rec.userId);
    setSelectedUsers(ans)
  }

  const mergeIntoPlayerBucket = (users) => {
    const merged = [...playerBucket];
    const ids = new Set(merged.map((p) => p.userId));
    users.forEach((u) => {
      if (u?.userId && !ids.has(u.userId)) {
        merged.push(u);
        ids.add(u.userId);
      }
    });
    setPlayerBucket(merged);
  };

  const addAllFromBucket = () => {
    if (!currentSelection || currentSelection === "ALL") {
      toast.info('Choose a bucket filter (not ALL), then use "Add all from bucket".');
      return;
    }
    const toAdd = selectedUsers.filter((su) => !playerBucket.some((pb) => pb.userId === su.userId));
    if (!toAdd.length) {
      toast.warning("No new players in this bucket to add.");
      return;
    }
    mergeIntoPlayerBucket(toAdd);
    toast.success(`${toAdd.length} player(s) added from bucket ${currentSelection}.`);
  };

  const addAllFromPool = () => {
    const poolUsers =
      currentSelection === "ALL" || !currentSelection
        ? selectedUsers
        : selectedUsers;
    const toAdd = poolUsers.filter((su) => !playerBucket.some((pb) => pb.userId === su.userId));
    if (!toAdd.length) {
      toast.warning("No players to add.");
      return;
    }
    mergeIntoPlayerBucket(toAdd);
    toast.success(`${toAdd.length} player(s) added from connection pool.`);
  }

  const removeAllToBucket = () => {
    setPlayerBucket([]);
    toast.info('Player selection cleared.');
  }

  const removeFromBucket = (rec) => {
    let initialPlayerBucket = [...playerBucket];
    // let initialSelectedUsers = [...selectedUsers];
    let ans = initialPlayerBucket.filter(us => us.userId !== rec.userId);
    setPlayerBucket(ans)
    // initialSelectedUsers.push(rec);
    // setSelectedUsers(initialSelectedUsers);
  }

  const handleCreateNewAuction = async () => {
    const errors = validateNewAuctionCreate({
      auctionName,
      venueName,
      sportsName,
      bucketWalletBalance,
      walletBalanceDifference,
      minimumBid,
      stepPrice,
      startDateTime,
      endDateTime,
      maxPlayersPerTeam,
      teams,
      playerBucket,
    });
    if (errors.length) {
      toast.error(errors[0]);
      return;
    }
    let formattedTeams = teams.map((t) => {
      const payload = {
        teamName: t.teamName,
        teamCaptain: t.teamCaptainUserId,
        teamViceCaptain: "",
        teamDescription: t.teamDescription,
        teamLogo: "",
      };
      if (isTeamWalletOverrideProvided(t.initialWalletBalance)) {
        payload.initialWalletBalance = Number(t.initialWalletBalance);
      }
      return payload;
    });
    const captainUserIds = new Set(
      teams.map((t) => t.teamCaptainUserId).filter(Boolean)
    );
    let formattedPlayers = playerBucket
      .map((player) => player.userId)
      .filter((userId) => !captainUserIds.has(userId));
    const biddableCount = formattedPlayers.length;
    const effectiveMaxPlayers = resolveEffectiveMaxPlayersPerTeam({
      biddableCount,
      teamCount: teams.length,
      maxPlayersPerTeam,
    });
    let newAuction = {
        auctionName,
        startTime: startDateTime,
        endTime: endDateTime,
        sportName: sportsName,
        bucketWalletBalance: Number(bucketWalletBalance),
        walletBalDifference:
          walletBalanceDifference !== null &&
          walletBalanceDifference !== "" &&
          walletBalanceDifference !== undefined
            ? Number(walletBalanceDifference)
            : 0,
        stepPrice: Number(stepPrice),
        venue: venueName,
        players: formattedPlayers,
        teams: formattedTeams,
        numberOfBuckets: Number(buckets) || 0,
        minimumBid: Number(minimumBid),
        showPlayerStats: shouldShowStats,
        maxPlayersPerTeam:
          maxPlayersPerTeam !== "" && maxPlayersPerTeam != null
            ? Number(maxPlayersPerTeam)
            : effectiveMaxPlayers > 0
              ? effectiveMaxPlayers
              : null,
    }
    try {
      const addedAuction = await addNewAuction({
        variables: {
          newAuctionInput: {
            ...newAuction,
            endTime: new Date(newAuction.endTime).toISOString(),
            startTime: new Date(newAuction.startTime).toISOString(),
          },
        },
      });
      if (addedAuction?.data?.addNewAuction) {
        navigate("/auctioneerDashboard");
      }
    } catch (err) {
      if (err?.networkError) {
        toast.error(
          "Cannot reach the API at localhost:4000. Start the auction backend (npm run start:dev) and try again."
        );
        return;
      }
      toast.error(err?.message || "Failed to create auction.");
    }
  };

  const addTeamCaptain = (addedCaptain) => {
    const captainErr = validateCaptainForTeam(addedCaptain.userId, addedCaptain.name);
    if (captainErr) {
      toast.error(captainErr);
      return;
    }
    let newCap = {
      firstName: addedCaptain.name.split(" ")[0],
      lastName: addedCaptain.name.split(" ")[1],
      userId: addedCaptain.userId
    }
    setTeamCaptain(newCap);
  }

  const renderStepsForms = () => {
    if (currentStep === 0) {
      return (
        <div className="auctionDetailsContainer">
          <div className="title">
            <h2>New Auction Form</h2>
            <span className="sliderTextAfter">Show Player Stats</span>
            <Switch
                        checked={shouldShowStats}
                        onChange={(checked, event) => setShouldShowStats(!shouldShowStats)}
                        checkedChildren={<CheckOutlined />}
                        unCheckedChildren={<CloseOutlined />}
                        defaultChecked
                    />
          </div>
          <div className="inputContainerStyles">
          <div className="innerTitle"><h4>Basic Auction Details</h4></div>
          <div className="inputLineStyles">
            <Input
              className="inputStyles"
              placeholder="Auction Name"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setAuctionName(e.target.value)}
              value={auctionName}
              suffix={
                <Tooltip title="Enter the Auction Name">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
            <Input
              placeholder="Venue"
              className="inputStyles"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setVenueName(e.target.value)}
              value={venueName}
              suffix={
                <Tooltip title="Enter the Venue">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
          </div>
          <div className="inputLineStyles">
            <Input
              className="inputStyles"
              placeholder="Sport Name"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setSportsName(e.target.value)}
              value={sportsName}
              suffix={
                <Tooltip title="Enter the Sport Name">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
            <div className="inputStyles roster-bucket-field">
              <Tooltip title="Roster bucket for this auction — must match Connections. Create buckets on the Connections page.">
                <Select
                  showSearch
                  allowClear
                  placeholder="Default connection bucket"
                  className="roster-bucket-select"
                  value={buckets || undefined}
                  onChange={(value) => setBuckets(value || "")}
                  options={rosterBucketOptions}
                  optionFilterProp="label"
                  notFoundContent={
                    <span className="roster-bucket-empty">
                      No buckets yet.{" "}
                      <Link to="/connections">Add on Connections</Link>
                    </span>
                  }
                />
              </Tooltip>
            </div>
          </div>
          <div className="inputLineStyles">
            <Input
              type="number"
              placeholder="Max players per team (optional)"
              className="inputStyles"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setMaxPlayersPerTeam(e.target.value)}
              value={maxPlayersPerTeam}
              suffix={
                <Tooltip title="Squad cap per team on the auction floor. If empty, floor uses fair split of pool ÷ teams.">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
          </div>
          </div>
          <div className="inputContainerStyles">
          <div className="innerTitle"><h4>Auction Calculation Details</h4></div>
          <div className="inputLineStyles">
            <Input
              className="inputStyles"
              type="number"
              placeholder="Initial Wallet Balance"
              prefix={<UserOutlined className="icon-prefix" />}
              allowClear
              onChange={(e) => setBucketWalletBalance(e.target.value)}
              value={bucketWalletBalance}
              suffix={
                <Tooltip title="Enter Initial Wallet Balance">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
            <Input
              type="number"
              placeholder="Wallet balance difference (optional)"
              className="inputStyles"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setWalletBalanceDifference(e.target.value)}
              value={walletBalanceDifference}
              allowClear
              suffix={
                <Tooltip title="Optional reserve rule at create; stored on the auction but not used on the live bid floor today.">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
          </div>
          <div className="inputLineStyles">
            <Input
            type="number"
              className="inputStyles"
              placeholder="Minimum Bid"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setMinimumBid(e.target.value)}
              value={minimumBid}
              suffix={
                <Tooltip title="Enter Minimum Bid">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
            <Input
              type="number"
              placeholder="Bid Raise By"
              className="inputStyles"
              onChange={(e) => setStepPrice(e.target.value)}
              value={stepPrice}
              prefix={<UserOutlined className="icon-prefix" />}
              suffix={
                <Tooltip title="Enter Bid Raise By">
                  <InfoCircleOutlined className="icon-suffix" />
                </Tooltip>
              }
            />
          </div>
          </div>
          <div className="inputContainerStyles">
          <div className="innerTitle"><h4>Auction Duration Details</h4></div>
          <div className="inputLineStyles">
            <DatePicker className="datetimeInputStyles" placeholder="Start Date and Time" showTime onChange={onChangeStart} onOk={onOkStart} />
            <DatePicker className="datetimeInputStyles" placeholder="End Date and Time" showTime onChange={onChangeEnd} onOk={onOkEnd} />
          </div>
          </div>
          <div className="button">
            <input type="button" value='Next' onClick={() => setCurrentStep(1)}/>
          </div>
        </div>
      )
    } else if (currentStep === 1) {
      return (
        <div className="formContainer">
          <div className="title">Team Details</div>
          {rosterBucket ? (
            <Alert
              type="info"
              showIcon
              className="teams-bucket-alert"
              message={`Team captains must be in connection bucket "${rosterBucket}" (set on Basic details).`}
              style={{ marginBottom: 16 }}
            />
          ) : (
            <Alert
              type="warning"
              showIcon
              className="teams-bucket-alert"
              message="Set Default connection bucket on Basic details before adding or uploading teams."
              style={{ marginBottom: 16 }}
            />
          )}
          <div className="teams-captain-pool-options">
            <Checkbox
              checked={enforceCaptainPlayerPool}
              onChange={(e) => setEnforceCaptainPlayerPool(e.target.checked)}
            >
              Also require captain in connection player pool
            </Checkbox>
            {enforceCaptainPlayerPool && (
              <div className="teams-captain-pool-filter">
                <span className="details">Pool bucket</span>
                <Select
                  style={{ minWidth: 200 }}
                  value={captainPlayerPoolFilter}
                  onChange={setCaptainPlayerPoolFilter}
                  options={captainPlayerPoolFilterOptions}
                />
              </div>
            )}
            <p className="teams-captain-floor-note">
              Captains are assigned on this step only. On create, each captain joins their team at
              sold price 0 and is not part of the Step 3 bidding pool.
            </p>
          </div>
          <form action="#">
            <div className="user-details">
              <div className="input-box newInputs">
                <span className="details">Team Name</span>
                <input onChange={(e) => setTeamName(e.target.value)} value={teamName} type="text" placeholder="Enter Team Name" required />
              </div>
              <div className="input-box newInputs">
                <span className="details">Team Captain</span>
                {/* <input type="text" placeholder="Enter Team Captain" required /> */}
                <AddPlayers searchInput={searchInput} setSearchInput={setSearchInput} addTeamCaptain={addTeamCaptain} />
              </div>
              {/* <div className="input-box newInputs">
                <span className="details">Team Vice Captain</span>
                <input type="text" placeholder="Enter Vice Team Captain" required />
              </div>
              <div className="input-box newInputs">
                <span className="details">Retained Players</span>
                <input type="text" placeholder="Retained Players" required />
              </div> */}
              <div className="input-box newInputs">
                <span className="details">Team Description</span>
                <input onChange={(e) => setTeamDescription(e.target.value)} value={teamDescription} type="text" placeholder="Enter Description" required />
              </div>
              {/* <div className="input-box newInputs">
                <span className="details">Team Logo</span>
                <Dropzone onDrop={acceptedFiles => console.log(acceptedFiles)}>
                {({getRootProps, getInputProps}) => (
                  <section className="dropzoneSection">
                    <div {...getRootProps()}>
                      <input {...getInputProps()} />
                      <p className="dropZonepText">+ Select Logo</p>
                    </div>
                  </section>
                )}
              </Dropzone>
              </div> */}
              <div className="button">
                <input type="button" value='Add Team' onClick={() => addNewTeam() } />
              </div>
              <div className="excelUploadSection">
                <div className="excelUploadHeader">
                  <span className="details">Upload Teams Excel</span>
                  <button
                    type="button"
                    className="templateLink"
                    onClick={handleDownloadTeamsTemplate}
                  >
                    Download Template
                  </button>
                </div>
                <Dropzone
                  accept={{
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
                  }}
                  multiple={false}
                  disabled={excelUploading}
                  onDrop={(acceptedFiles) => handleTeamsExcelUpload(acceptedFiles[0])}
                >
                  {({ getRootProps, getInputProps, isDragActive }) => (
                    <section
                      className={`dropzoneSection${isDragActive ? " dropzoneActive" : ""}`}
                      {...getRootProps()}
                    >
                      <input {...getInputProps()} />
                      <p className="dropZonepText">
                        {excelUploading
                          ? "Reading Excel..."
                          : "Drop an .xlsx file here, or click to upload"}
                      </p>
                      <p className="dropZoneHint">
                        {rosterBucket
                          ? `Captains must be in roster bucket "${rosterBucket}"${
                              enforceCaptainPlayerPool
                                ? ` and player pool (${
                                    captainPlayerPoolFilter === "ALL"
                                      ? "any connection"
                                      : captainPlayerPoolFilter
                                  })`
                                : ""
                            }.`
                          : "Set Default connection bucket on step 1 first."}
                      </p>
                    </section>
                  )}
                </Dropzone>
              </div>
              <div className="tableTitle">{`Teams Added (${teams.length})`}</div>
              <Table columns={teamsTableColumns} dataSource={teams} />
              <div className="button">
              <input type="button" value='Next' onClick={() => setCurrentStep(2)}/>
              </div>
            </div>
          </form>
        </div>
      )
    } else if (currentStep === 2) {
      return (
        <div className="formContainer">
          <div className="title">Players Bucket</div>
          <div className="excelUploadSection playersExcelSection">
            <div className="excelUploadHeader">
              <span className="details">Add players to this auction (.xlsx)</span>
              <button type="button" className="templateLink" onClick={handleDownloadPlayersTemplate}>
                Download Template
              </button>
            </div>
            <Dropzone
              accept={{
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
              }}
              multiple={false}
              disabled={playersExcelUploading}
              onDrop={(acceptedFiles) => handlePlayersExcelUpload(acceptedFiles[0])}
            >
              {({ getRootProps, getInputProps, isDragActive }) => (
                <section
                  className={`dropzoneSection${isDragActive ? " dropzoneActive" : ""}`}
                  {...getRootProps()}
                >
                  <input {...getInputProps()} />
                  <p className="dropZonepText">
                    {playersExcelUploading
                      ? "Reading Excel..."
                      : "Drop players list (.xlsx) — resolves by Email from your connections"}
                  </p>
                  <p className="dropZoneHint">Columns: Email (required), Full Name (optional)</p>
                </section>
              )}
            </Dropzone>
          </div>
          <Alert
            type="info"
            showIcon
            className="connections-roster-hint"
            message={
              <span>
                Import roster on <Link to="/connections">Connections</Link> (Master spreadsheet). Use buckets
                there to organize; pick players for this auction below.
              </span>
            }
          />
          <div className="player-actions-toolbar">
            <Space wrap>
              <Button className="action-btn" onClick={() => refetchConnections() }>Refetch Connections</Button>
              <Button className="action-btn" onClick={addAllFromBucket}>Add all from bucket</Button>
              <Button className="action-btn" onClick={addAllFromPool}>Add entire pool</Button>
              <Select
                placeholder="Select Bucket Name"
                defaultValue={"ALL"}
                style={{ width: 160 }}
                onChange={handleMenuClick}
                options={menuProps}
                className="bucket-select"
              />
              <Button className="action-btn" onClick={removeAllToBucket}>Reset All Player Selection</Button>
            </Space>
          </div>
          {loggedInUser &&
          loggedInUser.connections &&
          loggedInUser.connections.length && (
            <div className="new-auction-table-container">
              <div className="tableTitle">{`Connections (${loggedInUser.connections.length})`}</div>
              <div>
                <Table columns={tableColumnsInit} dataSource={selectedUsers.filter(su => !playerBucket.some(pb => su.userId === pb.userId))} currentSelection={currentSelection}/>
              </div>
              <div className="tableTitle">{`Tournament Players (${playerBucket.length})`}</div>
              <div>
                <Table columns={tableColumnsAuc} dataSource={playerBucket} />
              </div>
            </div>
          )}
          <div className="button">
            <input type="button" value='Next' onClick={() => setCurrentStep(3)}/>
          </div>
        </div>
      )
    } else {
      const preview = computeAuctionPreview({
        auctionName,
        venueName,
        sportsName,
        startDateTime,
        endDateTime,
        bucketWalletBalance,
        walletBalanceDifference,
        minimumBid,
        stepPrice,
        maxPlayersPerTeam,
        shouldShowStats,
        teams,
        playerBucket,
        connectionBucket: rosterBucket,
        connections: connectionsList,
      });
      const formatAmount = (n) =>
        n != null && !Number.isNaN(Number(n)) ? convertNumbers(Number(n)) : "—";
      const fairSplitFormula =
        preview.teamCount > 0
          ? `floor(${preview.biddableCount} ÷ ${preview.teamCount}) = ${preview.auctionPicksPerTeam}`
          : "—";
      const squadCapLine =
        preview.squadCapSource === "configured"
          ? `Auction picks per team: ${preview.auctionPicksPerTeam} (from max players per team on step 1) · total squad ${preview.totalSquadSlotsPerTeam} incl. captain`
          : `Auction picks per team (auto): ${fairSplitFormula} · total squad ${preview.totalSquadSlotsPerTeam} incl. captain`;
      const poolLine =
        preview.biddableSource === "connection_bucket"
          ? `Biddable players: ${preview.biddableCount} (estimated from bucket "${preview.connectionBucket}" — step 3 pool empty)`
          : preview.wizardPoolSize === preview.auctionPoolSize
            ? `Biddable players: ${preview.biddableCount}`
            : `Biddable players: ${preview.biddableCount} (${preview.wizardPoolSize} on step 3, ${preview.captainsExcludedFromPool} captain(s) excluded)`;
      return (
        <div className="formContainer summary-step">
          <div className="title">Summary &amp; auction rules</div>
          <List
            size="small"
            header={<strong>Auction</strong>}
            dataSource={[
              `${preview.auctionName || "—"} · ${preview.sportName || "—"} · ${preview.venueName || "—"}`,
              `Schedule: ${preview.startDateTime || "—"} → ${preview.endDateTime || "—"}`,
              preview.connectionBucket
                ? `Default connection bucket: ${preview.connectionBucket}`
                : "Default connection bucket: —",
              `Teams: ${preview.teamCount} · ${poolLine}`,
              `Player stats on floor: ${preview.showPlayerStats ? "Yes" : "No"}`,
            ]}
            renderItem={(item) => <List.Item>{item}</List.Item>}
          />
          <List
            size="small"
            header={<strong>Squad size (per team)</strong>}
            dataSource={[
              squadCapLine,
              `Captain: pre-assigned at sold price 0 (does not use auction pool or bidding)`,
              `Players to buy via auction (at create): ${preview.auctionPicksPerTeam} per team`,
              preview.squadCapSource === "configured" && preview.teamCount > 0
                ? `Fair split if cap unset: floor(${preview.biddableCount} ÷ ${preview.teamCount}) = ${preview.fairSplitPerTeam}`
                : null,
            ].filter(Boolean)}
            renderItem={(item) => <List.Item>{item}</List.Item>}
          />
          {preview.teamRosterRows?.length > 0 && (
            <div className="summary-team-roster-block">
              <div className="summary-team-roster-title">Per team</div>
              <Table
                size="small"
                pagination={preview.teamRosterRows.length > 12 ? { pageSize: 12 } : false}
                className="summary-team-roster-table"
                columns={[
                  { title: "Team", dataIndex: "teamName", key: "teamName" },
                  { title: "Captain", dataIndex: "captain", key: "captain" },
                  {
                    title: "Total squad slots",
                    dataIndex: "totalSquadSlots",
                    key: "totalSquadSlots",
                    render: (v, row) => (
                      <span title="Includes captain in roster count used on floor">
                        {v}{row.captainPrePlaced ? " (incl. captain)" : ""}
                      </span>
                    ),
                  },
                  {
                    title: "Auction buys",
                    dataIndex: "auctionPicksAtCreate",
                    key: "auctionPicksAtCreate",
                    render: (v) => (
                      <Tag color={v > 0 ? "green" : "default"}>{v}</Tag>
                    ),
                  },
                  {
                    title: "Resolved wallet",
                    dataIndex: "resolvedWalletBalance",
                    key: "resolvedWalletBalance",
                    render: (v, row) => (
                      <span>
                        {formatAmount(v)}
                        {row.usesDefaultPurse ? " (auction default)" : ""}
                      </span>
                    ),
                  },
                ]}
                dataSource={preview.teamRosterRows}
              />
            </div>
          )}
          <List
            size="small"
            header={<strong>Floor rules (preview)</strong>}
            dataSource={[
              preview.allTeamsSamePurse
                ? `Starting purse per team: ${formatAmount(preview.defaultStartingPurse)} (${preview.defaultStartingPurse})`
                : `Default starting purse: ${formatAmount(preview.defaultStartingPurse)} (${preview.defaultStartingPurse}) — per-team overrides on Teams step`,
              ...(preview.allTeamsSamePurse
                ? []
                : (preview.teamStartingPurses ?? []).map(
                    (row) =>
                      `${row.teamName}: ${formatAmount(row.startingPurse)} (${row.startingPurse})${
                        row.usesDefault ? " (default)" : ""
                      }`
                  )),
              `Minimum bid: ${formatAmount(preview.minimumBid)} (${preview.minimumBid}) · Bid step: ${formatAmount(preview.stepPrice)} (${preview.stepPrice})`,
              preview.allowedMaxBidExample != null
                ? `Example max opening bid (empty squad except captain): ${formatAmount(preview.allowedMaxBidExample)} (${preview.allowedMaxBidExample})`
                : null,
            ].filter(Boolean)}
            renderItem={(item) => <List.Item>{item}</List.Item>}
          />
          <p className="summary-captains-note">
            Captains are pre-placed on each team at sold price 0 when the auction is created.
          </p>
          {preview.warnings.map((w) => (
            <Alert key={w} type="warning" showIcon message={w} style={{ marginBottom: 8 }} />
          ))}
          <div className="button">
            <input type="button" value='Create Auction' onClick={() => handleCreateNewAuction()}/>
          </div>
        </div>
      );
    }
  }

  useEffect(() => {
    if (
      loggedInUserData &&
      loggedInUserData.getMe &&
      loggedInUserData.getMe.userId &&
      !loggedInUserLoading &&
      !loggedInUserError
    ) {
      let initialUsers = [];
      if (currentSelection === "" || currentSelection === "ALL") {
        loggedInUserData.getMe.connections.map((conn, i) => {
          initialUsers.push({
            key: i + 1,
            userId: conn?.user?.userId,
            name: `${conn?.user?.firstName} ${conn?.user?.lastName}`,
            email: `${conn?.user?.email}`,
            tags: conn?.user?.role,
            profileImage: conn?.user?.imageUrl
          });
        })
      } else {
        let filteredUsers = loggedInUserData.getMe.connections.filter(e => {
          if (currentSelection === "") {
            return e
          } else {
            return e.connectionBucket.some((buck => buck === currentSelection))
          }
        })
        filteredUsers.map((conn, i) => {
          initialUsers.push({
            key: i + 1,
            userId: conn?.user?.userId,
            name: `${conn?.user?.firstName} ${conn?.user?.lastName}`,
            email: `${conn?.user?.email}`,
            tags: conn?.user?.role,
            profileImage: conn?.user?.imageUrl
          });
        })
      }

      const bucketNameSet = new Set();
      (loggedInUserData.getMe.connectionBuckets || []).forEach((b) => b && bucketNameSet.add(b));
      loggedInUserData.getMe.connections.forEach((entry) => {
        normalizeConnectionBuckets(entry.connectionBucket).forEach((b) => {
          if (b && b !== "ALL") bucketNameSet.add(b);
        });
      });
      const menuProps = [...bucketNameSet].sort().map((bucketName) => ({
        value: bucketName,
        label: bucketName,
      }));
      menuProps.push({ value: "ALL", label: "ALL" })
      setMenuProps(menuProps)
      setSelectedUsers(initialUsers);
      setLoggedInUser(loggedInUserData.getMe);
    }
  }, [loggedInUserData, loggedInUserLoading, loggedInUserError, currentSelection]);
  const stepSubtitle = `Step ${currentStep + 1} of 4 — ${STEP_SUBTITLES[currentStep] || ""}`;

  return (
    <AuctioneerLayout
      activeNav="newAuction"
      title="Create auction"
      subtitle={stepSubtitle}
    >
      <div className="newAuctionContainer newAuctionContainer--in-shell">
        <div className="innterAuctionContainer">
          <Steps
            current={currentStep}
            className="stepsStyles"
            direction={stepsVertical ? 'vertical' : 'horizontal'}
            onChange={onStepChange}
            items={[
              {
                title: 'Basic Details',
                status: currentStep > 0 ? 'finish' : 'progress',
                icon: <SolutionOutlined />,
              },
              {
                title: 'Teams',
                status: currentStep > 1 ? 'finish' : 'progress',
                icon: <BarsOutlined />,
              },
              {
                title: 'Players',
                status: currentStep > 2 ? 'finish' : currentStep === 2 ? 'progress' : 'wait',
                icon: <TeamOutlined />,
              },
              {
                title: 'Summary',
                status: currentStep === 3 ? 'progress' : 'wait',
                icon: <InfoCircleOutlined />,
              },
            ]}
          />
          {renderStepsForms()}
        </div>
      </div>

      <Modal
        title="Teams import summary"
        className="teams-import-summary-modal"
        open={Boolean(teamsImportSummary)}
        onCancel={() => setTeamsImportSummary(null)}
        footer={[
          <Button key="close" type="primary" onClick={() => setTeamsImportSummary(null)}>
            Continue
          </Button>,
        ]}
        width={800}
        destroyOnClose
      >
        {teamsImportSummary && (
          <div className="import-summary-modal">
            {teamsImportSummary.importCommitted ? (
              <Alert
                type="success"
                showIcon
                className="import-summary-alert"
                message={`${teamsImportSummary.validEntries} team(s) added to this auction.`}
              />
            ) : teamsImportSummary.invalidEntries > 0 ? (
              <Alert
                type="error"
                showIcon
                className="import-summary-alert"
                message="No teams were added. Fix invalid rows and upload again."
              />
            ) : null}
            {teamsImportSummary.validEntries > 0 && teamsImportSummary.invalidEntries > 0 && (
              <Alert
                type="warning"
                showIcon
                className="import-summary-alert"
                message="Some rows were skipped. Valid teams were still added."
              />
            )}

            <div className="import-summary-stats">
              <div className="import-summary-stat">
                <span className="import-summary-stat-label">Valid rows</span>
                <span className="import-summary-stat-value import-summary-stat-value--ok">
                  {teamsImportSummary.validEntries}
                </span>
              </div>
              <div className="import-summary-stat">
                <span className="import-summary-stat-label">Invalid rows</span>
                <span
                  className={`import-summary-stat-value${
                    teamsImportSummary.invalidEntries > 0 ? " import-summary-stat-value--bad" : ""
                  }`}
                >
                  {teamsImportSummary.invalidEntries}
                </span>
              </div>
            </div>

            {teamsImportSummary.invalidRows?.length > 0 && (
              <section className="import-summary-section">
                <h4 className="import-summary-section-title">Invalid rows</h4>
                <Table
                  size="small"
                  className="import-summary-table"
                  rowKey="key"
                  dataSource={teamsImportSummary.invalidRows}
                  scroll={{ y: 240 }}
                  pagination={{ pageSize: 6, size: "small" }}
                  columns={[
                    { title: "Row #", dataIndex: "row", key: "row", width: 64 },
                    { title: "Team", dataIndex: "teamName", key: "teamName", width: 140 },
                    { title: "Captain", dataIndex: "captain", key: "captain", width: 180 },
                    {
                      title: "Reason",
                      dataIndex: "reasons",
                      key: "reasons",
                      render: (text) => <span className="import-summary-reason">{text}</span>,
                    },
                  ]}
                />
              </section>
            )}

            {teamsImportSummary.addedTeams?.length > 0 && (
              <section className="import-summary-section">
                <h4 className="import-summary-section-title">Teams added</h4>
                <Table
                  size="small"
                  className="import-summary-table"
                  rowKey="key"
                  dataSource={teamsImportSummary.addedTeams}
                  scroll={{ y: 240 }}
                  pagination={{ pageSize: 8, size: "small" }}
                  columns={[
                    { title: "Row #", dataIndex: "row", key: "row", width: 64 },
                    { title: "Team", dataIndex: "teamName", key: "teamName", width: 160 },
                    { title: "Captain email", dataIndex: "captain", key: "captain", width: 180 },
                    { title: "Resolved name", dataIndex: "captainName", key: "captainName" },
                  ]}
                />
              </section>
            )}
          </div>
        )}
      </Modal>
    </AuctioneerLayout>
  );
};

export default NewAuction;
