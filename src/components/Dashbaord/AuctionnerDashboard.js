import React, { useEffect, useState, memo } from 'react';
import { Select, message } from 'antd';
import { useQuery, useMutation } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import { GET_AUCTIONS } from '../../graphql/queries/auctionQueries';
import { UPDATE_AUCTION, SOFT_DELETE_AUCTION } from '../../graphql/mutations/auctionMutations';
import { GET_LOGGED_IN_USER } from '../../graphql/queries/userQueries';
import dayjs from 'dayjs';
import Modal from '../UtilityComponents/ModalComponent';
import AuctioneerLayout from './AuctioneerLayout';
import PromoteFantasyModal from '../Fantasy/PromoteFantasyModal';
import { getSportThumbnail } from '../../utils/sportImage';
import './AuctioneerDashboard.scss'

const AuctionnerDashboard = () => {
    const [currentTab, setCurrentTab] = useState('current');
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [configModalOpen, setConfigModalOpen] = useState(false);
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [promoteAuction, setPromoteAuction] = useState(null);
    const [auctionPendingDelete, setAuctionPendingDelete] = useState(null);
    const [selectedAuction, setSelectedAuction] = useState(null);
    const [selectedViewers, setSelectedViewers] = useState([]);
    const [configForm, setConfigForm] = useState({
        auctionName: '',
        sportName: '',
        venue: ''
    });
    const navigate = useNavigate();
    const { data, loading, error, refetch } = useQuery(GET_AUCTIONS);
    const { data: userData } = useQuery(GET_LOGGED_IN_USER);
    const [updateAuction, { loading: updateLoading }] = useMutation(UPDATE_AUCTION);
    const [softDeleteAuction, { loading: deleteLoading }] = useMutation(SOFT_DELETE_AUCTION, {
        refetchQueries: [{ query: GET_AUCTIONS }],
    });

    const handleSingleAuction = (auctionId) => {
        navigate(`/auction/${auctionId}`)
    }

    const handleOpenDeleteModal = (e, auction) => {
        e.stopPropagation();
        setAuctionPendingDelete(auction);
        setDeleteModalOpen(true);
    };

    const handleCloseDeleteModal = () => {
        setDeleteModalOpen(false);
        setAuctionPendingDelete(null);
    };

    const handleConfirmSoftDelete = async () => {
        if (!auctionPendingDelete?.auctionId) return;
        try {
            const result = await softDeleteAuction({
                variables: { auctionId: auctionPendingDelete.auctionId },
            });
            if (result.data?.softDeleteAuction) {
                message.success('Auction removed from your dashboard.');
                handleCloseDeleteModal();
                refetch();
            } else {
                message.error('Could not delete auction.');
            }
        } catch (err) {
            message.error(err?.message || 'Could not delete auction.');
        }
    };

    const handleConfigureAuction = (e, auction) => {
        e.stopPropagation();
        setSelectedAuction(auction);
        setConfigForm({
            auctionName: auction.auctionName || '',
            sportName: auction.sportName || '',
            venue: auction.venue || ''
        });
        setSelectedViewers(auction.viewers ? auction.viewers.map(v => v.userId) : []);
        setConfigModalOpen(true);
    }

    const handleCloseConfigModal = () => {
        setConfigModalOpen(false);
        setSelectedAuction(null);
        setSelectedViewers([]);
    }

    const handleConfigFormChange = (field, value) => {
        setConfigForm(prev => ({
            ...prev,
            [field]: value
        }));
    }

    const handleViewerChange = (values) => {
        setSelectedViewers(values);
    }

    const handleSaveConfiguration = async () => {
        try {
            const updateInput = {
                auctionId: selectedAuction.auctionId,
                auctionName: configForm.auctionName,
                sportName: configForm.sportName,
                venue: configForm.venue,
                viewers: selectedViewers
            };

            await updateAuction({
                variables: { updateAuctionInput: updateInput }
            });

            message.success('Auction configuration updated successfully');
            refetch();
            handleCloseConfigModal();
        } catch (error) {
            console.error('Error updating auction:', error);
            message.error('Failed to update auction configuration');
        }
    }

    const getViewerOptions = () => {
        if (userData?.getMe?.connections) {
            return userData.getMe.connections.map(conn => ({
                label: `${conn.user.firstName} ${conn.user.lastName} (${conn.user.email})`,
                value: conn.user.userId
            }));
        }
        return [];
    }

    const renderCurrentAuctions = () => {
        if (data && data.auctions && data.auctions.length) {
            return data.auctions.map((auc) => (
                <div 
                    key={auc.auctionId}
                    className="auction-card" 
                    onClick={() => handleSingleAuction(auc.auctionId)}
                >
                    <div className="auction-card-actions">
                        <button
                            type="button"
                            className="promote-fantasy-button"
                            onClick={(e) => { e.stopPropagation(); setPromoteAuction(auc); }}
                            aria-label="Promote to fantasy league"
                            title="Promote to Fantasy League"
                        >
                            <span className="promote-fantasy-label">Fantasy</span>
                        </button>
                        <button
                            type="button"
                            className="configure-auction-button"
                            onClick={(e) => handleConfigureAuction(e, auc)}
                            aria-label="Configure auction"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <circle cx="12" cy="12" r="3"/>
                                <path d="M12 1v6m0 6v6m9-9h-6m-6 0H3"/>
                            </svg>
                        </button>
                        <button
                            type="button"
                            className="delete-auction-button"
                            aria-label={`Delete auction ${auc.auctionName}`}
                            onClick={(e) => handleOpenDeleteModal(e, auc)}
                        >
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
                                <polyline points="3 6 5 6 21 6" />
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                        </button>
                    </div>
                    <div className="auction-card-header">
                        <span className="auction-date">{dayjs(auc.startTime).format('D MMM YY - h:mm a')}</span>
                    </div>
                    <div className="auction-card-body">
                        <div className="auction-icon">
                            {getSportThumbnail(auc.sportName) ? (
                              <img
                                className="auction-icon-img"
                                alt={auc.sportName || 'Sport'}
                                src={getSportThumbnail(auc.sportName)}
                              />
                            ) : (
                              <span className="auction-icon-fallback" aria-hidden>
                                {(auc.sportName || 'A').slice(0, 1).toUpperCase()}
                              </span>
                            )}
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
        <AuctioneerLayout
            activeNav="auctions"
            title="Auctioneer Dashboard"
            subtitle="Manage auction lifecycle"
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

            <Modal isOpen={configModalOpen} onClose={handleCloseConfigModal} showDefaultClose={false}>
                <div className="config-modal-content">
                    <h2 className="config-modal-title">Configure Auction</h2>
                    
                    <div className="config-form">
                        <div className="form-group">
                            <label className="form-label">Auction Name</label>
                            <input
                                type="text"
                                className="form-input"
                                value={configForm.auctionName}
                                onChange={(e) => handleConfigFormChange('auctionName', e.target.value)}
                                placeholder="Enter auction name"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Sport</label>
                            <input
                                type="text"
                                className="form-input"
                                value={configForm.sportName}
                                onChange={(e) => handleConfigFormChange('sportName', e.target.value)}
                                placeholder="Enter sport name"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Venue</label>
                            <input
                                type="text"
                                className="form-input"
                                value={configForm.venue}
                                onChange={(e) => handleConfigFormChange('venue', e.target.value)}
                                placeholder="Enter venue"
                            />
                        </div>

                        <div className="form-group">
                            <label className="form-label">Add Viewers</label>
                            <Select
                                mode="multiple"
                                className="viewer-select"
                                placeholder="Select viewers from your connections"
                                value={selectedViewers}
                                onChange={handleViewerChange}
                                options={getViewerOptions()}
                                showSearch
                                filterOption={(input, option) =>
                                    (option?.label ?? '').toLowerCase().includes(input.toLowerCase())
                                }
                                style={{ width: '100%' }}
                            />
                        </div>

                        <div className="config-modal-actions">
                            <button 
                                className="btn-cancel"
                                onClick={handleCloseConfigModal}
                            >
                                Cancel
                            </button>
                            <button 
                                className="btn-save"
                                onClick={handleSaveConfiguration}
                                disabled={updateLoading}
                            >
                                {updateLoading ? 'Saving...' : 'Save Changes'}
                            </button>
                        </div>
                    </div>
                </div>
            </Modal>

            <Modal isOpen={deleteModalOpen} onClose={handleCloseDeleteModal} showDefaultClose={false}>
                <div className="config-modal-content delete-auction-modal">
                    <h2 className="config-modal-title">Remove this auction?</h2>
                    <p className="delete-modal-description">
                        <strong>{auctionPendingDelete?.auctionName}</strong> will be hidden from dashboards only.
                        All auction data stays in the database.
                    </p>
                    <div className="config-modal-actions">
                        <button type="button" className="btn-cancel" onClick={handleCloseDeleteModal}>
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="btn-danger"
                            onClick={handleConfirmSoftDelete}
                            disabled={deleteLoading}
                        >
                            {deleteLoading ? 'Removing…' : 'Remove'}
                        </button>
                    </div>
                </div>
            </Modal>

            <PromoteFantasyModal
                auction={promoteAuction}
                open={Boolean(promoteAuction)}
                onClose={() => setPromoteAuction(null)}
            />
        </AuctioneerLayout>
    );
};

export default memo(AuctionnerDashboard);