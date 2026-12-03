use chrono::{NaiveDate, Utc};
use serde::{Deserialize, Serialize};
use utoipa::ToSchema;
use uuid::Uuid;
use validator::Validate;

#[derive(Debug, Serialize, Deserialize, ToSchema, Validate)]
pub struct CreateCooperativeRequest {
    #[validate(length(min = 1, max = 200, message = "Name must be 1-200 characters"))]
    pub name: String,
    #[serde(default)]
    #[validate(length(max = 1000, message = "Description must be under 1000 characters"))]
    pub description: Option<String>,
    #[validate(length(
        min = 1,
        max = 100,
        message = "Institution type must be 1-100 characters"
    ))]
    pub institution_type: String,
    #[validate(length(
        min = 1,
        max = 50,
        message = "Registration number must be 1-50 characters"
    ))]
    pub reg_no: String,
    #[serde(default)]
    #[validate(length(max = 20, message = "TIN must be under 20 characters"))]
    pub tin: Option<String>,
    #[serde(default)]
    #[validate(length(max = 500, message = "Address must be under 500 characters"))]
    pub address: Option<String>,
    #[serde(default)]
    #[validate(length(max = 500, message = "Postal address must be under 500 characters"))]
    pub postal_address: Option<String>,
    #[serde(default)]
    pub georeference: Option<String>,
    #[validate(length(min = 1, max = 100, message = "Region must be 1-100 characters"))]
    pub region: String,
    #[validate(length(
        min = 1,
        max = 100,
        message = "Geographic classification must be 1-100 characters"
    ))]
    pub geographic_classif: String,
    #[serde(default)]
    #[validate(length(max = 30, message = "Phone must be under 30 characters"))]
    pub phone: Option<String>,
    #[validate(length(min = 1, max = 100, message = "Sector must be 1-100 characters"))]
    pub sector: String,
    /// The sector in words, required when `sector` is "other".
    #[serde(default)]
    #[validate(length(max = 100, message = "Sector description must be under 100 characters"))]
    pub sector_other: Option<String>,
    #[serde(default)]
    pub responsible_financial: Option<Uuid>,
    #[serde(default)]
    pub responsible_non_financial: Option<Uuid>,
    #[serde(default = "default_status")]
    pub status: String,
    pub registered_on: NaiveDate,
    #[serde(default = "default_accounting_year")]
    pub accounting_year: String,
    #[serde(default = "default_tier")]
    pub tier: String,
    /// Mambu branch ID of the SACCO. When set, the cooperative is linked to it
    /// at creation and can be synced from Mambu.
    #[serde(default)]
    #[validate(length(max = 64, message = "Mambu branch ID must be under 64 characters"))]
    pub mambu_branch_id: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, ToSchema, Validate)]
pub struct UpdateCooperativeRequest {
    #[validate(length(min = 1, max = 200, message = "Name must be 1-200 characters"))]
    pub name: Option<String>,
    #[validate(length(max = 1000, message = "Description must be under 1000 characters"))]
    pub description: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct CooperativeResponse {
    pub id: String,
    pub name: String,
    pub path: Option<String>,
    pub parent_group_id: Option<String>,
    pub description: Option<String>,
    pub institution_type: Option<String>,
    pub region: Option<String>,
    /// Reporting tier ("basic" cooperatives use the questionnaire). Set when read from the database.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tier: Option<String>,
    /// Id of the cooperative in the database, as submissions refer to it
    /// (`id` is the Keycloak group). Absent for a group not registered yet.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub database_id: Option<uuid::Uuid>,
}

impl From<crate::models::keycloak::KeycloakGroup> for CooperativeResponse {
    fn from(group: crate::models::keycloak::KeycloakGroup) -> Self {
        let description = group
            .attributes
            .as_ref()
            .and_then(|attrs| attrs.get("description"))
            .and_then(|vals| vals.first())
            .cloned();

        let parent_group_id = group.path.as_ref().and_then(|p| {
            let parts: Vec<&str> = p
                .trim_end_matches(&format!("/{}", group.name))
                .split('/')
                .filter(|s| !s.is_empty())
                .collect();
            parts.last().map(|s| s.to_string())
        });

        Self {
            id: group.id,
            name: group.name,
            path: group.path,
            parent_group_id,
            description,
            institution_type: None,
            region: None,
            tier: None,
            database_id: None,
        }
    }
}

#[derive(Debug, Serialize, Deserialize, ToSchema, Validate)]
pub struct CreateCooperativeProfileRequest {
    #[validate(length(min = 1, max = 200, message = "Name must be 1-200 characters"))]
    pub name: String,
    #[validate(length(
        min = 1,
        max = 100,
        message = "Institution type must be 1-100 characters"
    ))]
    pub institution_type: String,
    #[validate(length(
        min = 1,
        max = 50,
        message = "Registration number must be 1-50 characters"
    ))]
    pub reg_no: String,
    #[serde(default)]
    #[validate(length(max = 20, message = "TIN must be under 20 characters"))]
    pub tin: Option<String>,
    #[serde(default)]
    #[validate(length(max = 500, message = "Address must be under 500 characters"))]
    pub address: Option<String>,
    #[serde(default)]
    #[validate(length(max = 500, message = "Postal address must be under 500 characters"))]
    pub postal_address: Option<String>,
    #[serde(default)]
    pub georeference: Option<String>,
    #[validate(length(min = 1, max = 100, message = "Region must be 1-100 characters"))]
    pub region: String,
    #[validate(length(
        min = 1,
        max = 100,
        message = "Geographic classification must be 1-100 characters"
    ))]
    pub geographic_classif: String,
    #[serde(default)]
    #[validate(length(max = 30, message = "Phone must be under 30 characters"))]
    pub phone: Option<String>,
    #[validate(length(min = 1, max = 100, message = "Sector must be 1-100 characters"))]
    pub sector: String,
    /// The sector in words, required when `sector` is "other".
    #[serde(default)]
    #[validate(length(max = 100, message = "Sector description must be under 100 characters"))]
    pub sector_other: Option<String>,
    #[serde(default)]
    pub responsible_financial: Option<Uuid>,
    #[serde(default)]
    pub responsible_non_financial: Option<Uuid>,
    #[serde(default = "default_status")]
    pub status: String,
    pub registered_on: NaiveDate,
    #[serde(default = "default_accounting_year")]
    pub accounting_year: String,
    #[serde(default = "default_tier")]
    pub tier: String,
    #[serde(default)]
    pub apex_group_id: Option<Uuid>,
    #[serde(default)]
    pub federation_org_id: Option<Uuid>,
    /// Mambu branch ID of the SACCO. When set, the cooperative is linked to it
    /// at creation and can be synced from Mambu.
    #[serde(default)]
    #[validate(length(max = 64, message = "Mambu branch ID must be under 64 characters"))]
    pub mambu_branch_id: Option<String>,
}

fn default_status() -> String {
    "Active".to_string()
}

fn default_accounting_year() -> String {
    "calendar".to_string()
}

fn default_tier() -> String {
    "standard".to_string()
}

#[derive(Debug, Serialize, Deserialize, ToSchema, Validate)]
pub struct UpdateCooperativeProfileRequest {
    #[serde(default)]
    #[validate(length(min = 1, max = 200, message = "Name must be 1-200 characters"))]
    pub name: Option<String>,
    #[serde(default)]
    #[validate(length(
        min = 1,
        max = 100,
        message = "Institution type must be 1-100 characters"
    ))]
    pub institution_type: Option<String>,
    #[serde(default)]
    #[validate(length(
        min = 1,
        max = 50,
        message = "Registration number must be 1-50 characters"
    ))]
    pub reg_no: Option<String>,
    #[serde(default)]
    #[validate(length(max = 20, message = "TIN must be under 20 characters"))]
    pub tin: Option<String>,
    #[serde(default)]
    #[validate(length(max = 500, message = "Address must be under 500 characters"))]
    pub address: Option<String>,
    #[serde(default)]
    #[validate(length(max = 500, message = "Postal address must be under 500 characters"))]
    pub postal_address: Option<String>,
    #[serde(default)]
    pub georeference: Option<String>,
    #[serde(default)]
    #[validate(length(min = 1, max = 100, message = "Region must be 1-100 characters"))]
    pub region: Option<String>,
    #[serde(default)]
    #[validate(length(
        min = 1,
        max = 100,
        message = "Geographic classification must be 1-100 characters"
    ))]
    pub geographic_classif: Option<String>,
    #[serde(default)]
    #[validate(length(max = 30, message = "Phone must be under 30 characters"))]
    pub phone: Option<String>,
    #[serde(default)]
    #[validate(length(min = 1, max = 100, message = "Sector must be 1-100 characters"))]
    pub sector: Option<String>,
    #[serde(default)]
    #[validate(length(max = 100, message = "Sector description must be under 100 characters"))]
    pub sector_other: Option<String>,
    #[serde(default)]
    pub responsible_financial: Option<Uuid>,
    #[serde(default)]
    pub responsible_non_financial: Option<Uuid>,
    #[serde(default)]
    pub status: Option<String>,
    #[serde(default)]
    pub registered_on: Option<NaiveDate>,
    #[serde(default)]
    pub accounting_year: Option<String>,
}

#[derive(Debug, Serialize, Deserialize, ToSchema)]
pub struct CooperativeProfileResponse {
    pub id: Uuid,
    pub keycloak_id: Option<String>,
    pub apex_id: Option<Uuid>,
    pub keycloak_group_id: Option<Uuid>,
    pub apex_group_id: Option<Uuid>,
    pub federation_org_id: Option<Uuid>,
    pub name: String,
    pub institution_type: Option<String>,
    pub reg_no: Option<String>,
    pub tin: Option<String>,
    pub address: Option<String>,
    pub postal_address: Option<String>,
    pub georeference: Option<String>,
    pub region: Option<String>,
    pub geographic_classif: Option<String>,
    pub phone: Option<String>,
    pub sector: Option<String>,
    pub sector_other: Option<String>,
    pub responsible_financial: Option<Uuid>,
    pub responsible_non_financial: Option<Uuid>,
    pub status: String,
    pub registered_on: Option<NaiveDate>,
    pub accounting_year: String,
    pub tier: String,
    pub created_at: chrono::DateTime<Utc>,
    pub updated_at: chrono::DateTime<Utc>,
    /// True once the cooperative has a submission: its type can then no longer change.
    /// Filled in by the single-profile endpoints; `false` in lists.
    #[serde(default)]
    pub has_submissions: bool,
}

impl CooperativeProfileResponse {
    pub fn with_submissions(mut self, has_submissions: bool) -> Self {
        self.has_submissions = has_submissions;
        self
    }
}

impl From<crate::entities::cooperative::Model> for CooperativeProfileResponse {
    fn from(m: crate::entities::cooperative::Model) -> Self {
        Self {
            id: m.id,
            keycloak_id: Some(m.keycloak_id),
            apex_id: Some(m.apex_id),
            keycloak_group_id: m.keycloak_group_id,
            apex_group_id: m.apex_group_id,
            federation_org_id: m.federation_org_id,
            name: m.name,
            institution_type: m.institution_type.map(|t| t.as_str().to_string()),
            reg_no: m.reg_no,
            tin: m.tin,
            address: m.address,
            postal_address: m.postal_address,
            georeference: m.georeference,
            region: m.region.map(|r| r.as_str().to_string()),
            geographic_classif: m.geographic_classif.map(|g| g.as_str().to_string()),
            phone: m.phone,
            sector: m.sector.map(|s| s.as_str().to_string()),
            sector_other: m.sector_other,
            responsible_financial: m.responsible_financial,
            responsible_non_financial: m.responsible_non_financial,
            status: m.status.as_str().to_string(),
            registered_on: m.registered_on,
            accounting_year: m.accounting_year.as_str().to_string(),
            tier: m.tier,
            created_at: m.created_at,
            updated_at: m.updated_at,
            has_submissions: false,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::collections::HashMap;

    fn make_keycloak_group(
        id: &str,
        name: &str,
        path: Option<&str>,
        attributes: Option<HashMap<String, Vec<String>>>,
        sub_groups: Vec<crate::models::keycloak::KeycloakGroup>,
    ) -> crate::models::keycloak::KeycloakGroup {
        crate::models::keycloak::KeycloakGroup {
            id: id.to_string(),
            name: name.to_string(),
            path: path.map(|s| s.to_string()),
            attributes,
            sub_groups,
        }
    }

    #[test]
    fn test_cooperative_response_from_keycloak_group_basic() {
        let group = make_keycloak_group(
            "coop-1",
            "Test Cooperative",
            Some("/apex-1/Test Cooperative"),
            None,
            vec![],
        );
        let response = CooperativeResponse::from(group);
        assert_eq!(response.id, "coop-1");
        assert_eq!(response.name, "Test Cooperative");
        assert_eq!(response.path, Some("/apex-1/Test Cooperative".to_string()));
        assert!(response.description.is_none());
        assert_eq!(response.parent_group_id, Some("apex-1".to_string()));
    }

    #[test]
    fn test_cooperative_response_extracts_description() {
        let mut attrs = HashMap::new();
        attrs.insert(
            "description".to_string(),
            vec!["A test cooperative".to_string()],
        );
        let group = make_keycloak_group(
            "coop-2",
            "Test Coop",
            Some("/apex-1/coop-2"),
            Some(attrs),
            vec![],
        );
        let response = CooperativeResponse::from(group);
        assert_eq!(response.description, Some("A test cooperative".to_string()));
    }

    #[test]
    fn test_cooperative_response_no_path() {
        let group = make_keycloak_group("coop-3", "No Path Coop", None, None, vec![]);
        let response = CooperativeResponse::from(group);
        assert!(response.path.is_none());
        assert!(response.parent_group_id.is_none());
    }

    #[test]
    fn test_create_cooperative_request_deserialization() {
        let json = r#"{
            "name": "My Coop",
            "description": "A description",
            "institution_type": "sacco",
            "reg_no": "COOP001",
            "region": "Hhohho",
            "geographic_classif": "Urban",
            "sector": "Finance",
            "registered_on": "2020-01-15"
        }"#;
        let req: CreateCooperativeRequest = serde_json::from_str(json).unwrap();
        assert_eq!(req.name, "My Coop");
        assert_eq!(req.description, Some("A description".to_string()));
        assert_eq!(req.institution_type, "sacco");
        assert_eq!(req.reg_no, "COOP001");
    }

    #[test]
    fn test_create_cooperative_request_minimal() {
        let json = r#"{
            "name": "My Coop",
            "institution_type": "sacco",
            "reg_no": "COOP001",
            "region": "Hhohho",
            "geographic_classif": "Urban",
            "sector": "Finance",
            "registered_on": "2020-01-15"
        }"#;
        let req: CreateCooperativeRequest = serde_json::from_str(json).unwrap();
        assert_eq!(req.name, "My Coop");
        assert!(req.description.is_none());
        assert_eq!(req.status, "Active");
        assert_eq!(req.accounting_year, "calendar");
    }

    #[test]
    fn test_update_cooperative_request_deserialization() {
        let json = r#"{"name": "Updated Coop", "description": "New desc"}"#;
        let req: UpdateCooperativeRequest = serde_json::from_str(json).unwrap();
        assert_eq!(req.name, Some("Updated Coop".to_string()));
        assert_eq!(req.description, Some("New desc".to_string()));
    }

    #[test]
    fn test_update_cooperative_request_empty() {
        let json = r#"{}"#;
        let req: UpdateCooperativeRequest = serde_json::from_str(json).unwrap();
        assert!(req.name.is_none());
        assert!(req.description.is_none());
    }

    #[test]
    fn test_create_profile_request_deserialization() {
        let json = r#"{
            "name": "Test Coop",
            "institution_type": "sacco",
            "reg_no": "COOP001",
            "region": "Hhohho",
            "geographic_classif": "Urban",
            "sector": "Finance",
            "registered_on": "2020-01-15"
        }"#;
        let req: CreateCooperativeProfileRequest = serde_json::from_str(json).unwrap();
        assert_eq!(req.name, "Test Coop");
        assert_eq!(req.institution_type, "sacco");
        assert_eq!(req.reg_no, "COOP001");
        assert_eq!(req.region, "Hhohho");
        assert_eq!(req.geographic_classif, "Urban");
        assert_eq!(req.sector, "Finance");
        assert_eq!(req.status, "Active");
        assert_eq!(req.accounting_year, "calendar");
    }

    #[test]
    fn test_update_profile_request_empty() {
        let json = r#"{}"#;
        let req: UpdateCooperativeProfileRequest = serde_json::from_str(json).unwrap();
        assert!(req.name.is_none());
        assert!(req.reg_no.is_none());
    }
}
