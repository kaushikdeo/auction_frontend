import React, { memo } from 'react';
import FantasyAppShell from './FantasyAppShell';
import { Motion } from './fantasyHelpers';

/** @deprecated Use FantasyAppShell directly. Kept for create/admin pages. */
const FantasyLayout = ({ children, title }) => (
  <FantasyAppShell>
    <Motion className="content">
      {title ? <h2>{title}</h2> : null}
      {children}
    </Motion>
  </FantasyAppShell>
);

export default memo(FantasyLayout);