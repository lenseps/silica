use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::service::crud::Persistable;

pub type StyleId = Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Style {
    pub id: StyleId,
    pub title: String,
    pub color: String,
    pub background_color: String,
}

impl Style {
    pub fn new(title: String, color: String, background_color: String) -> Self {
        Style {
            id: Uuid::new_v4(),
            title: title,
            color: color,
            background_color: background_color,
        }
    }
}

impl Persistable for Style {
    type Id = StyleId;

    fn get_id(&self) -> &Self::Id {
        &self.id
    }
    fn load_meta_from(&mut self, old: &Self) {
        self.id = old.id;
    }
}

#[cfg(test)]
mod tests {
    use crate::{models::styles::Style, service::crud::Persistable};

    #[test]
    fn test_persistent_load_meta_from_old_style() {
        let old_style: Style =
            Style::new("title".to_string(), "color".to_string(), "background".to_string());
        let mut new_style: Style =
            Style::new("title".to_string(), "color".to_string(), "background".to_string());

        new_style.load_meta_from(&old_style);

        assert_eq!(new_style.get_id(), old_style.get_id());
    }
}
