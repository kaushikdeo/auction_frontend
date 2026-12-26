import React, { useState } from 'react';
import { Modal, Form, Input, message, Button, ConfigProvider } from 'antd';
import FantasyDatePicker from './FantasyDatePicker';
import { useMutation, useQuery, useApolloClient } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import {
  PROMOTE_AUCTION_FANTASY,
  DELETE_FANTASY_LEAGUE_FOR_AUCTION,
} from '../../graphql/mutations/fantasyMutations';
import { FANTASY_LEAGUE_BY_AUCTION, FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { fantasyAntTheme } from './fantasyAntTheme';
import { refetchFantasyLeagueData, evictFantasyLeagueCache } from './fantasyApollo';
import './fantasy-afl.scss';

const PromoteFantasyModal = ({ auction, open, onClose }) => {
  const navigate = useNavigate();
  const client = useApolloClient();
  const [form] = Form.useForm();
  const [promote, { loading: promoteLoading }] = useMutation(PROMOTE_AUCTION_FANTASY);
  const [deleteForAuction, { loading: deleteLoading }] = useMutation(DELETE_FANTASY_LEAGUE_FOR_AUCTION);
  const [replaceBusy, setReplaceBusy] = useState(false);

  const { data: linkedData, refetch: refetchLinked } = useQuery(FANTASY_LEAGUE_BY_AUCTION, {
    variables: { auctionId: auction?.auctionId },
    skip: !open || !auction?.auctionId,
    fetchPolicy: 'network-only',
  });

  const linked = linkedData?.fantasyLeagueByAuction;
  const busy = promoteLoading || deleteLoading || replaceBusy;

  const runPromote = async (values) => {
    const { data } = await promote({
      variables: {
        input: {
          auctionId: auction.auctionId,
          name: values.name || auction.auctionName,
          slug: values.slug || undefined,
          auctionDate: values.auctionDate.format('YYYY-MM-DD'),
          kickoffDate: values.kickoffDate.format('YYYY-MM-DD'),
        },
      },
    });
    const newSlug = data.promoteAuctionToFantasyLeague.slug;
    await refetchFantasyLeagueData(client, newSlug);
    message.success('Fantasy league created from auction squads');
    onClose();
    navigate(`/fantasy/${newSlug}/admin`);
  };

  const onFinish = async (values) => {
    try {
      await runPromote(values);
    } catch (e) {
      message.error(e.graphQLErrors?.[0]?.message || e.message);
    }
  };

  const onDeleteLinked = async () => {
    try {
      const oldSlug = linked?.slug;
      await deleteForAuction({ variables: { auctionId: auction.auctionId } });
      if (oldSlug) evictFantasyLeagueCache(client, oldSlug);
      await client.refetchQueries({
        include: [{ query: FANTASY_LEAGUES }, { query: FANTASY_LEAGUE_BY_AUCTION, variables: { auctionId: auction.auctionId } }],
      });
      message.success('Fantasy league removed. You can promote this auction again.');
      await refetchLinked();
    } catch (e) {
      message.error(e.graphQLErrors?.[0]?.message || e.message);
    }
  };

  const onReplace = async () => {
    try {
      const values = await form.validateFields();
      setReplaceBusy(true);
      if (linked) {
        await deleteForAuction({ variables: { auctionId: auction.auctionId } });
      }
      await runPromote(values);
    } catch (e) {
      if (e?.errorFields) return;
      message.error(e.graphQLErrors?.[0]?.message || e.message);
    } finally {
      setReplaceBusy(false);
    }
  };

  return (
    <ConfigProvider theme={fantasyAntTheme}>
      <Modal
        open={open}
        onCancel={onClose}
        footer={null}
        title="Promote to Fantasy League"
        destroyOnClose
        className="fantasy-promote-modal-wrap"
        width={480}
        centered
      >
        <p className="promote-sub">
          Snapshots sold squads from this auction. You become league admin.
        </p>
        {linked ? (
          <div className="promote-linked-box">
            <strong>League already exists</strong>
            <p className="note">
              <b>{linked.name}</b> ({linked.slug}) · status {linked.status}. Delete it to recreate from this
              auction with new dates, or replace in one step below.
            </p>
            <Button danger loading={deleteLoading} disabled={busy} onClick={onDeleteLinked}>
              Delete existing league
            </Button>
          </div>
        ) : null}
        <Form
          form={form}
          layout="vertical"
          className="fantasy-form"
          onFinish={onFinish}
          initialValues={{ name: auction?.auctionName }}
        >
          <Form.Item name="name" label="League name">
            <Input className="control" placeholder="League display name" />
          </Form.Item>
          <Form.Item name="slug" label="Slug (optional)">
            <Input className="control" placeholder="auto if empty" />
          </Form.Item>
          <Form.Item name="auctionDate" label="Squad reveal day" rules={[{ required: true, message: 'Required' }]}>
            <FantasyDatePicker placeholder="Select date" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="kickoffDate" label="Kickoff day" rules={[{ required: true, message: 'Required' }]}>
            <FantasyDatePicker placeholder="Select date" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item className="promote-actions">
            {linked ? (
              <Button type="primary" block size="large" loading={busy} disabled={busy} onClick={onReplace}>
                Delete old league &amp; create new
              </Button>
            ) : (
              <Button type="primary" htmlType="submit" block size="large" loading={busy}>
                Create fantasy league
              </Button>
            )}
          </Form.Item>
        </Form>
      </Modal>
    </ConfigProvider>
  );
};

export default PromoteFantasyModal;