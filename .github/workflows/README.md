# KO-OP CI

[한국어](#최소-검사-원칙) · [English](#minimum-ci-coverage)

## 최소 검사 원칙

**변경으로 깨질 수 있는 동작을 확실하게 잡는 가장 작은 검사를 사용합니다.** 일반 PR의 목표는 5분 이내입니다. 시간을 맞추려고 합격 기준을 낮추거나 실패한 검사를 건너뛰지 않습니다.

1. **무엇이 깨지면 실패해야 하는지 먼저 정합니다.** 기존 검사가 같은 오류를 잡으면 재사용합니다. 빠진 조건만 기존 검사에 추가하고 빌드, 브라우저 기동, 작업을 중복하지 않습니다.
2. **변경된 기능과 영향을 받는 경로만 선택합니다.** 공통 코드는 영향을 받는 기능을 함께 검사합니다. 직접 참조로 찾기 어려운 기능은 [검사 선택 규칙](../../scripts/ci-tests.mjs)에 연결합니다.
3. **대표 사례와 필요한 경계값만 남깁니다.** 시뮬레이션은 필수 동작을 관측하면 끝냅니다. 상한까지 관측하지 못하면 실패합니다. 성능 측정에 필요한 표본과 기존 허용치는 유지합니다.
4. **비용을 확인합니다.** `npm run ci:plan`으로 관련 검사 선택을 확인하고 `npm run ci:related`로 실행합니다. 범위를 늘릴 때는 기존 검사가 놓치는 오류와 추가 소요 시간을 PR에 적습니다.

예를 들어 비행 검사는 각 방향에서 지도 반영 10회 이상, 목표 속도, 업로드와 자원 해제를 모두 확인하면 다음 방향으로 넘어갑니다. 장거리 비행은 수동 `flight-stress`에서 확인합니다.

[PR 검사](ci.yml)는 기존 [공통 작업](../actions/verify/action.yml)의 빌드를 재사용합니다. 전수 검사와 장시간 반복은 [야간·수동 전체 검사](full.yml)에 둡니다.

**머지 조건**은 그대로입니다. 최신 `main`과 현재 PR 커밋을 합친 결과에서 Quality Gate CI의 `verify`가 통과한 뒤에만 머지합니다. 새 커밋을 올리면 그 결과를 다시 확인합니다. UI/UX 변경에는 [AGENTS.md 6.1절](../../AGENTS.md#61-uiux-변경-필수-지침)의 승인도 필요합니다.

## Minimum CI coverage

**Use the smallest check that reliably catches the regression.** Ordinary PRs target five minutes. Keep pass criteria intact and never skip a failing check to meet that target.

1. **Define the failure first.** Reuse a check that catches the same bug. Extend it only for missing conditions. Avoid duplicate builds, browser launches and jobs.
2. **Select affected paths.** Include consumers of changed shared code. Add a [selection rule](../../scripts/ci-tests.mjs) for features that direct references cannot identify.
3. **Use representative cases and essential boundaries.** Stop simulations once all required events occur. Fail if the limit is reached first. Preserve the samples needed for reliable performance measurements and the existing thresholds.
4. **Check the cost.** Inspect `npm run ci:plan` and run `npm run ci:related`. When expanding coverage, describe the missed failure and added runtime in the PR.

For example, the flight check advances only after at least ten map updates in the current direction, target speed, uploads and resource disposal. Use the manual `flight-stress` mode for long flights.

[PR checks](ci.yml) reuse the build from the [shared action](../actions/verify/action.yml). Keep exhaustive checks and long runs in the [nightly and manual suite](full.yml).

**Merge only after Quality Gate CI’s `verify` passes** on the current PR head combined with the latest `main`. Check the new result after each push. UI/UX changes also require approval under [AGENTS.md §6.1](../../AGENTS.md#61-required-uiux-review).
