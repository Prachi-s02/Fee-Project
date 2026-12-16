import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useGroups } from '../hooks/useGroups';
import Input from '../components/common/Input';
import Select from '../components/common/Select';
import Textarea from '../components/common/Textarea';
import LoadingButton from '../components/common/LoadingButton';
import FormError from '../components/common/FormError';

const CUISINE_OPTIONS = [
  { value: 'Indian', label: 'Indian' },
  { value: 'Chinese', label: 'Chinese' },
  { value: 'Italian', label: 'Italian' },
  { value: 'Fast Food', label: 'Fast Food' },
  { value: 'South Indian', label: 'South Indian' },
  { value: 'Bakery & Desserts', label: 'Bakery & Desserts' },
  { value: 'Beverages', label: 'Beverages' },
  { value: 'Other', label: 'Other' }
];

export default function CreateGroupPage() {
  const { createGroup, loading } = useGroups();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [restaurantName, setRestaurantName] = useState('');
  const [cuisineType, setCuisineType] = useState('Indian');
  const [restaurantLocation, setRestaurantLocation] = useState('');
  const [meetupDate, setMeetupDate] = useState('');
  const [meetupTime, setMeetupTime] = useState('');
  const [maxMembers, setMaxMembers] = useState('4');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState({});
  const [generalError, setGeneralError] = useState('');

  const parsedMembers = Math.max(1, Math.min(20, parseInt(maxMembers, 10) || 4));
  const parsedEstCost = parseFloat(estimatedCost) || 0;

  const validate = () => {
    const errs = {};
    if (!name.trim()) {
      errs.name = 'Group name is required.';
    } else if (name.trim().length < 3) {
      errs.name = 'Group name must be at least 3 characters.';
    }
    if (!restaurantName.trim()) {
      errs.restaurantName = 'Food / Restaurant name is required.';
    }
    if (!cuisineType) {
      errs.cuisineType = 'Please select a cuisine type.';
    }
    if (!restaurantLocation.trim()) {
      errs.restaurantLocation = 'Restaurant location / address is required.';
    }
    if (!meetupDate) {
      errs.meetupDate = 'Date of meetup is required.';
    }
    if (!meetupTime) {
      errs.meetupTime = 'Time of meetup is required.';
    }
    const membersNum = parseInt(maxMembers, 10);
    if (!maxMembers || isNaN(membersNum) || membersNum < 2) {
      errs.maxMembers = 'Maximum members must be at least 2.';
    }
    const costNum = parseFloat(estimatedCost);
    if (!estimatedCost || isNaN(costNum) || costNum <= 0) {
      errs.estimatedCost = 'Estimated cost per person must be greater than ₹0.';
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGeneralError('');

    if (!validate()) return;

    try {
      const newGroup = await createGroup({
        name: name.trim(),
        restaurant_name: restaurantName.trim(),
        cuisine_type: cuisineType,
        restaurant_location: restaurantLocation.trim(),
        meetup_date: meetupDate,
        meetup_time: meetupTime,
        max_members: parsedMembers,
        estimated_cost: parsedEstCost,
        description: description.trim()
      });
      navigate(`/groups/${newGroup.id}`);
    } catch (err) {
      setGeneralError(err.message || 'Failed to create group.');
    }
  };

  return (
    <div className="single-form-page-container">
      <div className="card form-page-card form-page-card-wide">
        <div className="form-card-header">
          <Link to="/groups" className="back-link">
            ← Back to Groups
          </Link>
          <h2 className="form-card-title">Create a New Food Group</h2>
          <p className="form-card-subtitle">
            Plan a food meetup, share restaurant details, and choose how to split the bill.
          </p>
        </div>

        <FormError message={generalError} onDismiss={() => setGeneralError('')} />

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid-2">
            <Input
              id="group-name"
              label="Group Name"
              placeholder="e.g. Weekend Pizza Squad"
              value={name}
              onChange={(e) => setName(e.target.value)}
              error={errors.name}
              required
            />

            <Input
              id="group-restaurant"
              label="Food Name / Restaurant Name"
              placeholder="e.g. Domino's Pizza / Biryani Blues"
              value={restaurantName}
              onChange={(e) => setRestaurantName(e.target.value)}
              error={errors.restaurantName}
              required
            />
          </div>

          <div className="form-grid-2">
            <Select
              id="group-cuisine"
              label="Cuisine Type"
              value={cuisineType}
              onChange={(e) => setCuisineType(e.target.value)}
              options={CUISINE_OPTIONS}
              error={errors.cuisineType}
              placeholder=""
              required
            />

            <Input
              id="group-location"
              label="Restaurant Location / Address"
              placeholder="e.g. Shop 12, Main Market, Sector 14"
              value={restaurantLocation}
              onChange={(e) => setRestaurantLocation(e.target.value)}
              error={errors.restaurantLocation}
              required
            />
          </div>

          <div className="form-grid-2">
            <Input
              id="group-date"
              label="Date of Meetup"
              type="date"
              value={meetupDate}
              onChange={(e) => setMeetupDate(e.target.value)}
              error={errors.meetupDate}
              required
            />

            <Input
              id="group-time"
              label="Time of Meetup"
              type="time"
              value={meetupTime}
              onChange={(e) => setMeetupTime(e.target.value)}
              error={errors.meetupTime}
              required
            />
          </div>

          <div className="form-grid-2">
            <Input
              id="group-max-members"
              label="Maximum Number of Members"
              type="number"
              min="2"
              max="20"
              placeholder="e.g. 4"
              value={maxMembers}
              onChange={(e) => setMaxMembers(e.target.value)}
              error={errors.maxMembers}
              required
            />

            <Input
              id="group-est-cost"
              label="Estimated Cost Per Person (₹)"
              type="number"
              step="0.01"
              min="1"
              placeholder="e.g. 300"
              value={estimatedCost}
              onChange={(e) => setEstimatedCost(e.target.value)}
              error={errors.estimatedCost}
              required
            />
          </div>

          <Textarea
            id="group-desc"
            label="Short Description (Optional)"
            placeholder="e.g. Splitting dinner thalis and cold drinks after evening lab"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
          />

          <div className="form-actions-row">
            <Link to="/groups" className="btn btn-outline">
              Cancel
            </Link>
            <LoadingButton
              type="submit"
              variant="primary"
              loading={loading}
            >
              Create Group
            </LoadingButton>
          </div>
        </form>
      </div>
    </div>
  );
}
