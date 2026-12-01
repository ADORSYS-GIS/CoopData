mod common;

use std::sync::Arc;

use axum::extract::{Path, State};
use axum::{Extension, Json};
use common::mock_db::{
    apex_claims, apex_row, cooperative_row, mock_postgres, MockDbApp, MockKeycloak,
};
use coop_data_backend::api::dto::cooperative::UpdateCooperativeProfileRequest;
use coop_data_backend::api::handlers::cooperative::update_cooperative_profile;
use coop_data_backend::api::middleware::AuditContext;
use coop_data_backend::entities::enums::CooperativeSector;
use coop_data_backend::error::AppError;
use uuid::Uuid;

const APEX_NAME: &str = "apex-name";
const APEX_GROUP_ID: &str = "apex-group-uuid";
const COOP_GROUP: &str = "coop-group-uuid";

/// Sends a profile update for a registered cooperative named "Umhlaba SACCO" with
/// registration number "REG-001" and TIN "1234567", and returns the handler's error.
///
/// DB sequence up to the checks under test:
/// 1. cooperative_repo.find_by_id → [coop]
/// 2. keycloak resolve_group (HTTP), then apex_repo.find_by_keycloak_id → [apex]
async fn rejected_update(body: serde_json::Value) -> AppError {
    let apex_id = Uuid::new_v4();
    let coop_id = Uuid::new_v4();
    let mut coop = cooperative_row(coop_id, COOP_GROUP, apex_id);
    coop.name = "Umhlaba SACCO".to_string();
    coop.reg_no = Some("REG-001".to_string());
    coop.tin = Some("1234567".to_string());
    coop.sector = Some(CooperativeSector::Agriculture);

    let db = mock_postgres()
        .append_query_results(vec![vec![coop]])
        .append_query_results(vec![vec![apex_row(apex_id, APEX_GROUP_ID, Uuid::new_v4())]]);
    let kc = MockKeycloak::start(APEX_NAME, APEX_GROUP_ID, COOP_GROUP).await;
    let app = MockDbApp::with_mock_keycloak(db, kc.url()).await;

    let request: UpdateCooperativeProfileRequest =
        serde_json::from_value(body).expect("valid update body");
    let audit = AuditContext {
        ip_address: None,
        user_agent: None,
    };

    match update_cooperative_profile(
        State(app.state),
        Extension(Arc::new(apex_claims(APEX_GROUP_ID))),
        Extension(audit),
        Path(coop_id),
        Json(request),
    )
    .await
    {
        Ok(_) => panic!("the update should have been rejected"),
        Err(e) => e,
    }
}

#[tokio::test]
async fn renaming_a_registered_cooperative_is_rejected() {
    let err = rejected_update(serde_json::json!({ "name": "Umhlaba SACCO Ltd" })).await;

    assert!(matches!(err, AppError::Conflict(_)), "got {err:?}");
}

#[tokio::test]
async fn changing_the_registration_number_is_rejected() {
    let err = rejected_update(serde_json::json!({
        "name": "Umhlaba SACCO",
        "reg_no": "REG-002"
    }))
    .await;

    assert!(matches!(err, AppError::Conflict(_)), "got {err:?}");
}

#[tokio::test]
async fn changing_a_recorded_tin_is_rejected() {
    let err = rejected_update(serde_json::json!({
        "name": "Umhlaba SACCO",
        "reg_no": "REG-001",
        "tin": "7654321"
    }))
    .await;

    assert!(matches!(err, AppError::Conflict(_)), "got {err:?}");
}

#[tokio::test]
async fn other_sector_without_a_description_is_rejected() {
    let err = rejected_update(serde_json::json!({
        "name": "Umhlaba SACCO",
        "reg_no": "REG-001",
        "sector": "other"
    }))
    .await;

    assert!(matches!(err, AppError::BadRequest(_)), "got {err:?}");
}
