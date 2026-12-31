import { sidebarConfig, useSidebarOpenState } from '@backstage/core-components';
import { Link } from '@backstage/ui';
import { LogoFull } from './LogoFull';
import { LogoIcon } from './LogoIcon';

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

export const SidebarLogo = () => {
  const { isOpen } = useSidebarOpenState();

  return (
    <div style={rootStyle}>
      <Link href="/" standalone style={linkStyle} aria-label="Home">
        {isOpen ? <LogoFull /> : <LogoIcon />}
      </Link>
    </div>
  );
};
