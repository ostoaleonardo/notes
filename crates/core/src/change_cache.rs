use crate::error::Result;
use std::sync::{Arc, Mutex};

pub struct ChangeCache<T> {
	slot: Mutex<Option<(u64, Arc<T>)>>,
}

impl<T> Default for ChangeCache<T> {
	fn default() -> Self {
		Self {
			slot: Mutex::new(None),
		}
	}
}

impl<T> ChangeCache<T> {
	pub fn get(&self, version: u64, load: impl FnOnce() -> Result<T>) -> Result<Arc<T>> {
		let mut slot = self
			.slot
			.lock()
			.unwrap_or_else(|poisoned| poisoned.into_inner());

		if let Some((cached, value)) = slot.as_ref()
			&& *cached == version
		{
			return Ok(Arc::clone(value));
		}

		let value = Arc::new(load()?);
		*slot = Some((version, Arc::clone(&value)));

		Ok(value)
	}
}
