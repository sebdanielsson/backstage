/*
 * Copyright 2026 The Backstage Authors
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

import { coreApis, type QueryClientApi } from '@backstage/frontend-plugin-api';
import type { ApiRef } from '../system';

export type { QueryClientApi };

/**
 * The `ApiRef` of `QueryClientApi`.
 *
 * @remarks
 *
 * The TanStack Query client that is shared by the whole app. Pass it to the
 * TanStack Query hooks, for example
 * `useQuery(options, useApi(queryClientApiRef))`.
 *
 * @public
 */
export const queryClientApiRef: ApiRef<QueryClientApi> = coreApis.queryClient;
