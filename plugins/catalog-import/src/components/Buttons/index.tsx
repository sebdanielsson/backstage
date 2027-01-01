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

import { useTranslationRef } from '@backstage/frontend-plugin-api';
import { Button, ButtonLink, Flex } from '@backstage/ui';
import { ReactNode } from 'react';

import { catalogImportTranslationRef } from '../../translation';
import styles from './Buttons.module.css';

type ButtonProps = {
  children?: ReactNode;
  disabled?: boolean;
  onClick?: () => void;
};

export const ButtonRow = (props: { children: ReactNode }) => (
  <Flex gap="0" className={styles.row}>
    {props.children}
  </Flex>
);

export const NextButton = (
  props: ButtonProps & { loading?: boolean; type?: 'submit' },
) => {
  const { children, disabled, loading, onClick, type } = props;

  return (
    <Button
      variant="primary"
      className={styles.button}
      type={type}
      isDisabled={disabled || loading}
      isPending={loading}
      onPress={onClick}
    >
      {children}
    </Button>
  );
};

export const BackButton = (props: ButtonProps) => {
  const { t } = useTranslationRef(catalogImportTranslationRef);
  const { children, disabled, onClick } = props;

  return (
    <Button
      variant="secondary"
      className={`${styles.button} ${styles.outlined}`}
      isDisabled={disabled}
      onPress={onClick}
    >
      {children || t('buttons.back')}
    </Button>
  );
};

export const ViewComponentButton = (props: {
  children: ReactNode;
  to: string;
}) => {
  return (
    <ButtonLink variant="primary" className={styles.button} href={props.to}>
      {props.children}
    </ButtonLink>
  );
};
