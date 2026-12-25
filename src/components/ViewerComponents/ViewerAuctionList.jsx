import React, { useEffect, useState, memo } from 'react';
import { useQuery } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { GET_VIEWER_AUCTIONS } from '../../graphql/queries/userQueries';
import dayjs from 'dayjs';
import ViewerLayout from './ViewerLayout';
import './ViewerDashboard.scss'

const ViewerAuctionList = () => {
    const [currentTab, setCurrentTab] = useState('current');
    const navigate = useNavigate();
    const [fetchedAuction, setFetchedAuctions] = useState([]);
    const { data: viewerAuctionData, loading: viewerAuctionLoading, error: viewerAuctionError } = useQuery(GET_VIEWER_AUCTIONS);

    useEffect(() => {
        if (!viewerAuctionLoading && !viewerAuctionError && viewerAuctionData && viewerAuctionData.getViewerAuctions && viewerAuctionData.getViewerAuctions.length) {
            setFetchedAuctions(viewerAuctionData.getViewerAuctions)
        }
    }, [viewerAuctionData, viewerAuctionLoading, viewerAuctionError])

    const handleSingleAuction = (auctionId) => {
        navigate(`/viewerAuction/${auctionId}`)
    }

    const renderCurrentAuctions = () => {
        if (fetchedAuction && fetchedAuction.length) {
            return fetchedAuction.map((auc) => (
                <div 
                    key={auc.auctionId}
                    className="auction-card" 
                    onClick={() => handleSingleAuction(auc.auctionId)}
                >
                    <div className="auction-card-header">
                        <span className="auction-date">{dayjs(auc.startTime).format('D MMM YY - h:mm a')}</span>
                    </div>
                    <div className="auction-card-body">
                        <div className="auction-icon">
                            <img
                                className='auction-icon-img'
                                alt={auc.sportName}
                                src={auc.sportName && auc.sportName.includes("Cricket") ? "https://res.cloudinary.com/dfrmnqtwi/image/upload/v1735954806/ol3wjmj7k9oexbgql1hj.jpg" : ""}
                            />
                        </div>
                        <h3 className='auction-title'>{auc.auctionName}</h3>
                    </div>
                    <div className="auction-card-footer">
                        <div className="auction-detail">
                            <span className="detail-label">Creator</span>
                            <span className="detail-value">{auc?.createdBy?.firstName} {auc?.createdBy?.lastName}</span>
                        </div>
                        <div className="auction-detail">
                            <span className="detail-label">Sport</span>
                            <span className="detail-value">{auc.sportName}</span>
                        </div>
                        <div className="auction-detail">
                            <span className="detail-label">Venue</span>
                            <span className="detail-value">{auc.venue}</span>
                        </div>
                    </div>
                </div>
            ))
        }
        return <div className="no-auctions">No current auctions</div>
    }

    const renderPastAuctions = () => {
        return <div className="no-auctions">No past auctions</div>
    };

    return (
        <ViewerLayout
            activeNav="auctions"
            title="Viewer Dashboard"
            subtitle="View available auctions"
        >
                    <div className="tabs-container">
                        <div className="tabs-header">
                            <button 
                                className={`tab-button ${currentTab === 'current' ? 'active' : ''}`}
                                onClick={() => setCurrentTab('current')}
                            >
                                Current Auctions
                            </button>
                            <button 
                                className={`tab-button ${currentTab === 'past' ? 'active' : ''}`}
                                onClick={() => setCurrentTab('past')}
                            >
                                Past Auctions
                            </button>
                        </div>

                        <div className="tabs-content">
                            {currentTab === 'current' && (
                                <div className="auctions-grid">
                                    {renderCurrentAuctions()}
                                </div>
                            )}
                            {currentTab === 'past' && (
                                <div className="auctions-grid">
                                    {renderPastAuctions()}
                                </div>
                            )}
                        </div>
                    </div>
        </ViewerLayout>
    );
};

export default memo(ViewerAuctionList);