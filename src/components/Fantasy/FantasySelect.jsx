import React from 'react';
import { Select } from 'antd';

const FantasySelect = ({ className, popupClassName, ...props }) => (
  <Select
    className={['control', className].filter(Boolean).join(' ')}
    popupClassName={['afl-select-popup', popupClassName].filter(Boolean).join(' ')}
    {...props}
  />
);

export default FantasySelect;