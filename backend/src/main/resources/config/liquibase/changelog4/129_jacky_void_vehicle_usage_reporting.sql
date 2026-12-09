CREATE OR REPLACE VIEW asset.vehicle_usage_accumulated_report AS
SELECT
    uuid_generate_v4() AS id,
    usage.asset,
    DATE_TRUNC('day', usage.start_datetime AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Manila') AS date_of_usage,
    SUM(CAST(usage.end_odometer_reading AS DECIMAL) - CAST(usage.start_odometer_reading AS DECIMAL)) AS accumulated_odometer,
    SUM(CAST(usage.end_fuel_reading AS DECIMAL) - CAST(usage.start_fuel_reading AS DECIMAL)) AS accumulated_fuel
FROM asset.vehicle_usage_monitoring usage
WHERE COALESCE(usage.deleted, false) = false
GROUP BY
    usage.asset,
    DATE_TRUNC('day', usage.start_datetime AT TIME ZONE 'UTC' AT TIME ZONE 'Asia/Manila')
ORDER BY date_of_usage DESC;

CREATE OR REPLACE VIEW asset.asset_preventive_kms AS
WITH latest_apm AS (
    SELECT
        preventive.*,
        (
            SELECT usage.end_odometer_reading
            FROM asset.vehicle_usage_monitoring usage
            WHERE usage.asset = preventive.asset
              AND COALESCE(usage.deleted, false) = false
            ORDER BY usage.created_date DESC
            LIMIT 1
        )::numeric AS latest_usage
    FROM asset.asset_preventive_maintenance preventive
    WHERE preventive.schedule_type = 'KILOMETERS'
),
adjusted AS (
    SELECT
        latest.*,
        CASE
            WHEN MOD(latest.latest_usage::numeric, latest.occurrence::numeric) > 0
                THEN TRUNC(latest.latest_usage / latest.occurrence::numeric) + 1
            ELSE latest.latest_usage::numeric / latest.occurrence::numeric
        END AS adjusted_raw
    FROM latest_apm latest
),
nearest AS (
    SELECT
        adjusted.*,
        adjusted.start_basis::numeric + (adjusted.occurrence::numeric * adjusted.adjusted_raw) AS next_nearest
    FROM adjusted
)
SELECT *
FROM nearest
WHERE latest_usage >= (next_nearest - reminder_schedule::numeric)
  AND latest_usage <= (next_nearest + reminder_schedule::numeric);
