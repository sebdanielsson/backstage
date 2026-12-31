/*
 * Copyright 2022 The Backstage Authors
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

import { Link } from '@backstage/ui';
import { RiBugFill, RiGithubFill } from '@remixicon/react';

import { ReportIssueTemplate, Repository } from './types';

type IssueLinkProps = {
  template: ReportIssueTemplate;
  repository: Repository;
};

const getIcon = ({ type }: Repository) => {
  if (type === 'github') {
    return RiGithubFill;
  }
  return RiBugFill;
};

const getName = ({ type }: Repository) => {
  return type.charAt(0).toUpperCase() + type.slice(1);
};

const getUrl = (repository: Repository, template: ReportIssueTemplate) => {
  const { title, body } = template;
  const encodedTitle = encodeURIComponent(title);
  const encodedBody = encodeURIComponent(body);
  const { protocol, resource, owner, name, type } = repository;

  const url = `${protocol}://${resource}/${owner}/${name}`;
  const encodedUrl = encodeURI(url);
  if (type === 'github') {
    return `${encodedUrl}/issues/new?title=${encodedTitle}&body=${encodedBody}`;
  }
  return `${encodedUrl}/issues/new?issue[title]=${encodedTitle}&issue[description]=${encodedBody}`;
};

export const IssueLink = ({ template, repository }: IssueLinkProps) => {
  const Icon = getIcon(repository);
  const url = getUrl(repository, template);

  return (
    <Link
      className="report-issue-link"
      href={url}
      target="_blank"
      rel="noopener"
      title="Opens in a new window"
    >
      <Icon size={24} aria-hidden />
      {`Open new ${getName(repository)} issue`}
    </Link>
  );
};
