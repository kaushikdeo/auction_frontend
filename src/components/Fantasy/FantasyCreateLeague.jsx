import React from 'react';
import { Form, Input, Button, InputNumber, message } from 'antd';
import FantasyDatePicker from './FantasyDatePicker';
import { useMutation, useQuery } from '@apollo/client';
import { useNavigate } from 'react-router-dom';
import FantasyAppShell from './FantasyAppShell';
import { CREATE_FANTASY_LEAGUE } from '../../graphql/mutations/fantasyMutations';
import { FANTASY_LEAGUES } from '../../graphql/queries/fantasyQueries';
import { sectionHead, Motion } from './fantasyHelpers';
import { fantasyListQueryOptions } from './fantasyApollo';

const FantasyCreateLeague = () => {
  const navigate = useNavigate();
  const { data: listData } = useQuery(FANTASY_LEAGUES, fantasyListQueryOptions);
  const leagues = listData?.fantasyLeagues || [];
  const [createLeague, { loading }] = useMutation(CREATE_FANTASY_LEAGUE);

  const onFinish = async (values) => {
    try {
      const slug =
        values.slug ||
        values.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');
      const { data } = await createLeague({
        variables: {
          input: {
            name: values.name,
            slug,
            edition: values.edition,
            description: values.description,
            eventDates: values.eventDates,
            auctionDate: values.auctionDate.format('YYYY-MM-DD'),
            kickoffDate: values.kickoffDate.format('YYYY-MM-DD'),
            predictionMinutes: values.predictionMinutes || 5,
          },
        },
      });
      message.success('League created');
      navigate(`/fantasy/${data.createFantasyLeague.slug}/admin`);
    } catch (e) {
      message.error(e.message);
    }
  };

  return (
    <FantasyAppShell leagues={leagues} activeTab="admin">
      <Motion className="content">
        {sectionHead('Create Fantasy League', 'Manual setup · you become admin')}
        <Motion className="admin-panel fantasy-form">
          <Form layout="vertical" onFinish={onFinish} initialValues={{ predictionMinutes: 5 }} requiredMark={false}>
            <Form.Item name="name" label="League name" rules={[{ required: true, message: 'Required' }]}>
              <Input className="control" />
            </Form.Item>
            <Form.Item name="slug" label="URL slug (optional)">
              <Input className="control" placeholder="auto-generated from name" />
            </Form.Item>
            <Form.Item name="edition" label="Edition">
              <Input className="control" placeholder="Season 6" />
            </Form.Item>
            <Form.Item name="eventDates" label="Display dates">
              <Input className="control" placeholder="24 & 26 Jan 2027" />
            </Form.Item>
            <Form.Item name="description" label="Description">
              <Input.TextArea className="control" rows={2} />
            </Form.Item>
            <Form.Item
              name="auctionDate"
              label="Squad reveal / auction day (IST)"
              rules={[{ required: true, message: 'Required' }]}
            >
              <FantasyDatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="kickoffDate" label="Kickoff day (IST)" rules={[{ required: true, message: 'Required' }]}>
              <FantasyDatePicker style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="predictionMinutes" label="Match prediction window (minutes)">
              <InputNumber min={2} max={60} style={{ width: '100%' }} />
            </Form.Item>
            <Motion className="actions">
              <Button type="primary" htmlType="submit" loading={loading}>
                Create & open organiser desk
              </Button>
            </Motion>
          </Form>
        </Motion>
      </Motion>
    </FantasyAppShell>
  );
};

export default FantasyCreateLeague;