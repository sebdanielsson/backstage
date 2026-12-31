/*
 * Copyright 2020 The Backstage Authors
 *
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *
 *     http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */
import { RiArticleLine } from '@remixicon/react';
import LogoFull from './LogoFull';
import LogoIcon from './LogoIcon';

import {
  Sidebar,
  SidebarItem,
  SidebarPage,
  sidebarConfig,
  SidebarDivider,
  useSidebarOpenState,
  Link,
} from '@backstage/core-components';
import { NavContentBlueprint } from '@backstage/plugin-app-react';

const rootStyle = {
  width: sidebarConfig.drawerWidthClosed,
  height: 3 * sidebarConfig.logoHeight,
  display: 'flex',
  flexFlow: 'row nowrap',
  alignItems: 'center',
  marginBottom: -14,
};

const linkStyle = {
  width: sidebarConfig.drawerWidthClosed,
  marginLeft: 24,
};

const SidebarLogo = () => {
  const { isOpen } = useSidebarOpenState();

  return (
    <div style={rootStyle}>
      <Link
        to="/docs/default/component/local/"
        underline="none"
        style={linkStyle}
      >
        {isOpen ? <LogoFull /> : <LogoIcon />}
      </Link>
    </div>
  );
};

export const SidebarNav = (): React.ReactElement => (
  <SidebarPage>
    <Sidebar>
      <SidebarLogo />
      <SidebarDivider />
      {/* Global nav, not org-specific */}
      <SidebarItem
        icon={() => <RiArticleLine />}
        to="/docs/default/component/local"
        text="Docs Preview"
      />
      {/* End global nav */}
    </Sidebar>
  </SidebarPage>
);

export const SidebarContent = NavContentBlueprint.make({
  params: {
    component: () => <SidebarNav />,
  },
});
