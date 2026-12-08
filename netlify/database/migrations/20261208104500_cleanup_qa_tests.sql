-- Clean up pre-submission QA test reviews (votes cascade automatically via ON DELETE CASCADE)
DELETE FROM reviews
WHERE is_featured = FALSE;
