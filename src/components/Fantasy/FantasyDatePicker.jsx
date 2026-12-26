import React from 'react';
import { DatePicker } from 'antd';

const FantasyDatePicker = ({ className, popupClassName, ...props }) => (
  <DatePicker
    className={['control', className].filter(Boolean).join(' ')}
    popupClassName={['afl-picker-popup', popupClassName].filter(Boolean).join(' ')}
    {...props}
  />
);

export default FantasyDatePicker;