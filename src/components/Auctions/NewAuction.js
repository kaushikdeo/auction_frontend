import React, { useEffect, useState } from "react";
import './newAuction.scss'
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
  Switch
 } from "antd";
 import Dropzone from 'react-dropzone'
import { InfoCircleOutlined, LoadingOutlined, SmileOutlined, SolutionOutlined, UserOutlined, TeamOutlined, BarsOutlined, DownOutlined, CheckOutlined, CloseOutlined } from '@ant-design/icons';
import { useMutation, useQuery, useLazyQuery } from "@apollo/client";
import { useNavigate } from "react-router-dom";
import { saveAs } from "file-saver";
import { toast } from "react-toastify";
import { ADD_NEW_AUCTION } from "../../graphql/mutations/auctionMutations";
import { GET_LOGGED_IN_USER, SEARCH_USERS_BY_EMAIL } from "../../graphql/queries/userQueries";
import AddConnections from "../User/AddConnections";
import AddPlayers from "./AddPlayers";
import UserProfileUploadWidget from "../UtilityComponents/UserProfileUploadWidget";
import { useAuthContext } from "../../hooks/useAuthContext";
import { parseTeamsExcel, downloadTeamsExcelTemplate } from "../../utils/parseTeamsExcel";
import { parsePlayersExcel, downloadPlayersExcelTemplate } from "../../utils/parsePlayersExcel";
import { uploadConnectionsExcel } from "../../utils/uploadConnectionsExcel";
import AuctioneerLayout from "../Dashbaord/AuctioneerLayout";

const STEP_SUBTITLES = ["Basic details", "Teams", "Players"];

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
  const teamsTableColumnsInit = [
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
    // {
    //   title: "Tags",
    //   key: "tags",
    //   dataIndex: "tags",
    //   render: (_, { tags }) => (
    //     <>
    //       {tags.map((tag) => {
    //         let color = tag.length > 5 ? "geekblue" : "green";
    //         if (tag === "loser") {
    //           color = "volcano";
    //         }
    //         return (
    //           <Tag color={color} key={tag}>
    //             {tag.toUpperCase()}
    //           </Tag>
    //         );
    //       })}
    //     </>
    //   ),
    // },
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
  const [minimumBid, setMinimumBid] = useState(0);
  const [stepPrice, setStepPrice] = useState(0);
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
  const [loggedInUser, setLoggedInUser] = useState(null);
  const [playerBucket, setPlayerBucket] = useState([]);
  const [buckets, setBuckets] = useState('');
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [searchInput, setSearchInput] = useState("");
  const [excelUploading, setExcelUploading] = useState(false);
  const [playersExcelUploading, setPlayersExcelUploading] = useState(false);
  const [connectionsExcelUploading, setConnectionsExcelUploading] = useState(false);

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

  const addNewTeam = () => {
    let initTeams = [...teams];
    let newTeam = {
      key: `${teamName}-${teamCaptain.userId}-${initTeams.length}`,
      teamName,
      teamCaptain: `${teamCaptain.firstName} ${teamCaptain.lastName}`,
      teamCaptainUserId: teamCaptain.userId,
      // teamViceCaptain,
      teamDescription
    }
    initTeams.push(newTeam);
    setTeamName("")
    setTeamCaptain("")
    setTeams(initTeams);
    setTeamDescription("");
    setSearchInput("");
  }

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
      const rows = await parseTeamsExcel(file);
      const nextTeams = [...teams];
      const usedNames = new Set(nextTeams.map((team) => team.teamName.trim().toLowerCase()));
      const usedCaptains = new Set(nextTeams.map((team) => team.teamCaptainUserId));
      const skipped = [];

      for (const row of rows) {
        if (!row.teamName || !row.captain) {
          skipped.push(`Row ${row.rowNumber}: Team Name and Team Captain are required.`);
          continue;
        }

        const nameKey = row.teamName.toLowerCase();
        if (usedNames.has(nameKey)) {
          skipped.push(`Row ${row.rowNumber}: Team "${row.teamName}" already exists.`);
          continue;
        }

        const captainUser = await resolveCaptain(row.captain);
        if (!captainUser?.userId) {
          skipped.push(`Row ${row.rowNumber}: Captain "${row.captain}" was not found.`);
          continue;
        }

        if (usedCaptains.has(captainUser.userId)) {
          skipped.push(`Row ${row.rowNumber}: Captain "${row.captain}" is already assigned.`);
          continue;
        }

        nextTeams.push({
          key: `${row.teamName}-${captainUser.userId}-${nextTeams.length}`,
          teamName: row.teamName,
          teamCaptain: `${captainUser.firstName} ${captainUser.lastName}`,
          teamCaptainUserId: captainUser.userId,
          teamDescription: row.teamDescription,
        });
        usedNames.add(nameKey);
        usedCaptains.add(captainUser.userId);
      }

      const addedCount = nextTeams.length - teams.length;
      setTeams(nextTeams);

      if (addedCount) {
        toast.success(`${addedCount} team${addedCount === 1 ? "" : "s"} added from Excel.`);
      }
      if (skipped.length) {
        toast.warning(skipped.slice(0, 3).join(" "));
      }
      if (!addedCount && !skipped.length) {
        toast.warning("No teams were added from the Excel file.");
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

  const handleConnectionsMasterUpload = async (file) => {
    if (!file || !loggedInUser?.userId) return;
    const bucketName = (buckets || "").trim() || "PoolA";
    setConnectionsExcelUploading(true);
    try {
      await uploadConnectionsExcel(file, {
        auctioneerUserId: loggedInUser.userId,
        bucketName,
      });
      await refetch();
      toast.success("Connections updated from Master spreadsheet. Refetch applied.");
    } catch (err) {
      toast.error(err?.message || "Connections upload failed.");
    } finally {
      setConnectionsExcelUploading(false);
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

  const addAllToBucket = () => {
    let initialSelectedUsers = [...selectedUsers];
    let allPlayers = [...initialSelectedUsers, ...playerBucket];
    const unique = [...new Set(allPlayers.map(item => item.userId))];
    const uniqueArray = [...new Map(allPlayers.map(obj => [obj.userId, obj])).values()];
    if (initialSelectedUsers?.length !== 0) {
      setPlayerBucket(uniqueArray);
      setSelectedUsers([])
    }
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

  const handleCreateNewAuction = async (values) => {
    let formattedTeams = teams.map(t => {
      return {
        teamName: t.teamName,
        teamCaptain: t.teamCaptainUserId,
        teamViceCaptain: "",
        teamDescription: t.teamDescription,
        teamLogo: "",
      }
    })
    let formattedPlayers = playerBucket.map(player => player.userId)
    let newAuction = {
        auctionName,
        startTime: startDateTime,
        endTime: endDateTime,
        sportName: sportsName,
        bucketWalletBalance: Number(bucketWalletBalance),
        walletBalDifference: Number(walletBalanceDifference),
        stepPrice: Number(stepPrice),
        venue: venueName,
        players: formattedPlayers,
        teams: formattedTeams,
        numberOfBuckets: Number(buckets) || 0,
        minimumBid: Number(minimumBid),
        showPlayerStats: shouldShowStats,
    }
    let addedAuction = await addNewAuction({
      variables: {
        newAuctionInput: {
          ...newAuction,
          endTime: new Date(newAuction.endTime).toISOString(),
          startTime: new Date(newAuction.startTime).toISOString(),
        },
      },
    });
    if (addedAuction && addedAuction.data && addedAuction.data.addNewAuction) {
      navigate("/auctioneerDashboard");
    }
    // Implement your logic to handle form submission
  };

  const addTeamCaptain = (addedCaptain) => {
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
            <Input
              placeholder="Buckets"
              className="inputStyles"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setBuckets(e.target.value)}
              value={buckets}
              suffix={
                <Tooltip title="Enter the Bucket Names seperated by commas">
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
              placeholder="Wallet Balance Difference"
              className="inputStyles"
              prefix={<UserOutlined className="icon-prefix" />}
              onChange={(e) => setWalletBalanceDifference(e.target.value)}
              value={walletBalanceDifference}
              allowClear
              suffix={
                <Tooltip title="Enter Wallet Balance Difference">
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
                        Columns: Team Name, Team Captain Email, Team Description
                      </p>
                    </section>
                  )}
                </Dropzone>
              </div>
              <div className="tableTitle">{`Teams Added (${teams.length})`}</div>
              <Table columns={teamsTableColumnsInit} dataSource={teams} />
              <div className="button">
              <input type="button" value='Next' onClick={() => setCurrentStep(2)}/>
              </div>
            </div>
          </form>
        </div>
      )
    } else {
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
          <div className="excelUploadSection connectionsExcelSection">
            <div className="excelUploadHeader">
              <span className="details">Import connections (legacy Master sheet)</span>
            </div>
            <Dropzone
              accept={{
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"],
              }}
              multiple={false}
              disabled={connectionsExcelUploading}
              onDrop={(acceptedFiles) => handleConnectionsMasterUpload(acceptedFiles[0])}
            >
              {({ getRootProps, getInputProps, isDragActive }) => (
                <section
                  className={`dropzoneSection${isDragActive ? " dropzoneActive" : ""}`}
                  {...getRootProps()}
                >
                  <input {...getInputProps()} />
                  <p className="dropZonepText">
                    {connectionsExcelUploading
                      ? "Uploading to connections..."
                      : `POST /excel_upload — bucket: ${(buckets || "").trim() || "PoolA"}`}
                  </p>
                </section>
              )}
            </Dropzone>
          </div>
          <div className="player-actions-toolbar">
            <Space wrap>
              <Button className="action-btn" onClick={() => refetchConnections() }>Refetch Connections</Button>
              <Button className="action-btn" onClick={addAllToBucket}>Add All Players To Auctions</Button>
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
            <input type="button" value='Create Auction' onClick={() => handleCreateNewAuction()}/>
          </div>
        </div>
      )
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

      let allBuckets = [];
      loggedInUserData.getMe.connections.map((entry, index) => {
        allBuckets.push(entry.connectionBucket);
      });
      const uniqueBuckets = [...new Set(allBuckets.flat())];
      const menuProps = uniqueBuckets.map ((bucketName) => {
        return { value: bucketName, label: bucketName }
      })
      menuProps.push({ value: "ALL", label: "ALL" })
      setMenuProps(menuProps)
      setSelectedUsers(initialUsers);
      setLoggedInUser(loggedInUserData.getMe);
    }
  }, [loggedInUserData, loggedInUserLoading, loggedInUserError, currentSelection]);
  const stepSubtitle = `Step ${currentStep + 1} of 3 — ${STEP_SUBTITLES[currentStep] || ""}`;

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
                status: currentStep > 2 ? 'finish' : 'progress',
                icon: <TeamOutlined />,
              },
            ]}
          />
          {renderStepsForms()}
        </div>
      </div>
    </AuctioneerLayout>
  );
};

export default NewAuction;
