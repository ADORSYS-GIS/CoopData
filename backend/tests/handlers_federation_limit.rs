mod common;

use std::sync::Arc;

use axum::extract::State;
use axum::routing::{get, post};
use axum::{Extension, Json, Router};
use common::mambu::serve;
use common::mock::TestApp;
use common::mock_db::ministry_claims;
use coop_data_backend::api::dto::federation::CreateFederationRequest;
use coop_data_backend::api::handlers::federation::create_federation;
use coop_data_backend::api::middleware::AuditContext;
use coop_data_backend::error::AppError;
use sea_orm::DatabaseConnection;

/// A Keycloak stand-in that already holds one organization (the federation).
fn keycloak_with_one_federation() -> Router {
    Router::new()
        .route(
            "/realms/test-realm/protocol/openid-connect/token",
            post(|| async {
                Json(serde_json::json!({
                    "access_token": "mock-admin-token",
                    "expires_in": 3600,
                    "token_type": "Bearer",
                }))
            }),
        )
        .route(
            "/admin/realms/test-realm/organizations",
            get(|| async {
                Json(serde_json::json!([{
                    "id": "fed-1",
                    "name": "national-federation",
                    "enabled": true,
                }]))
            }),
        )
}

#[tokio::test]
async fn a_second_federation_is_rejected() {
    let url = serve(keycloak_with_one_federation()).await;
    let app = TestApp::with_db_and_keycloak_url(DatabaseConnection::default(), url).await;
    let request: CreateFederationRequest = serde_json::from_value(serde_json::json!({
        "name": "Second Federation",
        "domains": [{ "name": "second.example" }]
    }))
    .expect("valid create body");

    let result = create_federation(
        State(app.state),
        Extension(Arc::new(ministry_claims())),
        Extension(AuditContext {
            ip_address: None,
            user_agent: None,
        }),
        Json(request),
    )
    .await;

    match result {
        Err(AppError::Conflict(message)) => assert!(message.contains("Only one federation")),
        Err(other) => panic!("expected a conflict, got {other:?}"),
        Ok(_) => panic!("a second federation must not be created"),
    }
}
