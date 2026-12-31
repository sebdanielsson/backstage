/*
 * Copyright 2021 The Backstage Authors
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

import { useState } from 'react';

import { ButtonIcon, Tooltip, TooltipTrigger } from '@backstage/ui';
import { RiMoonLine, RiSunLine } from '@remixicon/react';

import { appThemeApiRef, useApi } from '@backstage/frontend-plugin-api';

import {
  TechDocsReaderPage,
  TechDocsReaderPageHeader,
  TechDocsReaderPageContent,
} from '@backstage/plugin-techdocs';

const Themes = {
  LIGHT: 'light',
  DARK: 'dark',
} as const;

export const TechDocsThemeToggle = () => {
  const appThemeApi = useApi(appThemeApiRef);
  const [theme, setTheme] = useState<(typeof Themes)[keyof typeof Themes]>(
    appThemeApi.getActiveThemeId() === Themes.DARK ? Themes.DARK : Themes.LIGHT,
  );

  const themes = {
    [Themes.LIGHT]: {
      icon: RiMoonLine,
      title: 'Dark theme',
    },
    [Themes.DARK]: {
      icon: RiSunLine,
      title: 'Light theme',
    },
  };

  const { title, icon: Icon } = themes[theme];

  const handleSetTheme = () => {
    setTheme(prevTheme => {
      const newTheme = prevTheme === Themes.LIGHT ? Themes.DARK : Themes.LIGHT;
      appThemeApi.setActiveThemeId(newTheme);
      return newTheme;
    });
  };

  return (
    <TooltipTrigger>
      <ButtonIcon
        aria-label={title}
        variant="tertiary"
        size="medium"
        icon={<Icon />}
        onPress={handleSetTheme}
        style={{ marginRight: 'var(--bui-space-4)', alignSelf: 'center' }}
      />
      <Tooltip>{title}</Tooltip>
    </TooltipTrigger>
  );
};

export const DefaultTechDocsPage = () => {
  return (
    <TechDocsReaderPage>
      <TechDocsReaderPageHeader />
      <TechDocsReaderPageContent withSearch={false} />
    </TechDocsReaderPage>
  );
};

export const techDocsPage = <DefaultTechDocsPage />;
