import { useContext } from "react";
import { gql, useQuery } from "@apollo/client";
import { ReloadOutlined } from "@ant-design/icons";
import { Alert, Button, Card, Empty, Skeleton, Typography, theme } from "antd";
import Decimal from "decimal.js";
import { AccountContext } from "@/components/accessControl/AccountContext";
import { isInAnyRole } from "@/components/accessControl/AccessManager";
import type { GetProjectGasolineBalancesQuery } from "@/graphql/gql/graphql";
import styles from "./ProjectGasolineBalances.module.css";

const GET_PROJECT_GASOLINE_BALANCES = gql`
  query GetProjectGasolineBalances {
    projectGasolineBalances {
      projectId
      projectCode
      projectName
      locationName
      sharedLocation
      balance
      unit
    }
  }
`;

const title = "GASOLINE balance by project";
const inventoryRoles = ["ROLE_ADMIN", "ROLE_INVENTORY"];

export default function ProjectGasolineBalances() {
  const account = useContext(AccountContext);
  const companyId = account.currentCompany?.id;

  if (!companyId || !isInAnyRole(inventoryRoles, account.user.roles)) {
    return null;
  }

  return <GasolineBalanceChart key={companyId} />;
}

function GasolineBalanceChart() {
  const { token } = theme.useToken();
  const { data, loading, error, refetch } = useQuery<GetProjectGasolineBalancesQuery>(
    GET_PROJECT_GASOLINE_BALANCES,
    { fetchPolicy: "no-cache", notifyOnNetworkStatusChange: true }
  );

  const projects = (data?.projectGasolineBalances ?? []).flatMap((project) =>
    project ? [project] : []
  );
  const values = projects.map(({ balance }) => Number(balance ?? 0));
  const min = values.reduce((smallest, value) => Math.min(smallest, value), 0);
  const max = values.reduce((largest, value) => Math.max(largest, value), 0);
  const range = max - min || 1;
  const zero = max === min ? 100 : (max / range) * 100;

  return (
    <Card
      size="small"
      title={title}
      extra={
        <Button
          type="text"
          size="small"
          aria-label="Refresh GASOLINE balances"
          icon={<ReloadOutlined />}
          loading={loading}
          onClick={() => void refetch().catch(() => {})}
        />
      }>
      {error ? (
        <Alert
          type="error"
          showIcon
          message={
            error.graphQLErrors.some(({ message }) =>
              message.includes("Multiple active items are named GASOLINE")
            )
              ? "Multiple active items are named GASOLINE. Check the item master."
              : "Couldn’t load GASOLINE balances."
          }
        />
      ) : loading && !data ? (
        <Skeleton active title={false} paragraph={{ rows: 2 }} />
      ) : projects.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="No projects or active GASOLINE item found."
        />
      ) : (
        <div className={styles.scroll} role="region" aria-label={title} tabIndex={0}>
          <ul className={styles.projects} role="list">
            {projects.map((project, index) => {
              const value = values[index];
              const height = (Math.abs(value) / range) * 100;
              const name = project.projectName || project.projectCode || "Unnamed project";
              const label = [project.projectCode, project.projectName, project.locationName]
                .filter(Boolean)
                .join(" · ");
              const quantity = project.balance == null
                ? "—"
                : [
                    new Decimal(project.balance)
                      .toFixed(2)
                      .replace(/\B(?=(\d{3})+\.)/g, ","),
                    project.unit,
                  ]
                    .filter(Boolean)
                    .join(" ");

              return (
                <li key={project.projectId} className={styles.project} title={label}>
                  <Typography.Text className={styles.label} strong ellipsis title={quantity}>
                    {quantity}
                  </Typography.Text>
                  <div className={styles.plot} aria-hidden="true">
                    <div
                      className={styles.baseline}
                      style={{ top: `${zero}%`, background: token.colorBorder }}
                    />
                    {value !== 0 && (
                      <div
                        className={styles.bar}
                        style={{
                          top: `${value > 0 ? zero - height : zero}%`,
                          height: `${height}%`,
                          background: value > 0 ? token.colorPrimary : token.colorError,
                        }}
                      />
                    )}
                  </div>
                  <Typography.Text className={`${styles.label} ${styles.projectName}`}>
                    {name}
                  </Typography.Text>
                  {project.projectName && project.projectCode && (
                    <Typography.Text className={styles.label} type="secondary" ellipsis>
                      {project.projectCode}
                    </Typography.Text>
                  )}
                  {project.balance == null ? (
                    <Typography.Text type="secondary">No inventory location</Typography.Text>
                  ) : project.sharedLocation ? (
                    <Typography.Text type="secondary">Shared location</Typography.Text>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </Card>
  );
}
