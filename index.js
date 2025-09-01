const expressFramework = require('express');
const mongoDatabase = require('mongoose');
const corsMiddleware = require('cors');
require('dotenv').config();
const pathModule = require('path');

const serverApp = expressFramework();
const serverPort = process.env.PORT || 3000;


serverApp.use(corsMiddleware());
serverApp.use(expressFramework.json());
serverApp.use(expressFramework.urlencoded({ extended: true }));

serverApp.use(expressFramework.static(pathModule.join(__dirname, 'public')));

mongoDatabase.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/Taskmanager')
.then(() => {
    console.log('✅ Connected to MongoDB successfully');
})
.catch((connectionError) => {
    console.warn('⚠️  MongoDB connection failed:', connectionError.message);
    console.log('📝 Server will run without database functionality');
    console.log('💡 To enable full features, start MongoDB or update MONGODB_URI in .env');
});


const taskDataStructure = new mongoDatabase.Schema({
    title: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        trim: true
    },
    status: {
        type: String,
        enum: ['pending', 'in-progress', 'completed'],
        default: 'pending'
    },
    priority: {
        type: String,
        enum: ['low', 'medium', 'high'],
        default: 'medium'
    },
    dueDate: {
        type: Date
    },
    createdAt: {
        type: Date,
        default: Date.now
    },
    updatedAt: {
        type: Date,
        default: Date.now
    }
});

taskDataStructure.pre('save', function(next) {
    this.updatedAt = Date.now();
    next();
});

const TaskModel = mongoDatabase.model('Task', taskDataStructure, 'tasks');


serverApp.get('/api/tasks', async (requestData, responseData) => {
    try {
        if (mongoDatabase.connection.readyState !== 1) {
            return responseData.status(503).json({ message: 'Database not connected' });
        }
        const allTasks = await TaskModel.find().sort({ createdAt: -1 });
        responseData.json(allTasks);
    } catch (fetchError) {
        responseData.status(500).json({ message: fetchError.message });
    }
});

serverApp.get('/api/tasks/:id', async (requestData, responseData) => {
    try {
        const singleTask = await TaskModel.findById(requestData.params.id);
        if (!singleTask) {
            return responseData.status(404).json({ message: 'Task not found' });
        }
        responseData.json(singleTask);
    } catch (findError) {
        responseData.status(500).json({ message: findError.message });
    }
});

serverApp.post('/api/tasks', async (requestData, responseData) => {
    try {
        if (mongoDatabase.connection.readyState !== 1) {
            return responseData.status(503).json({ message: 'Database not connected' });
        }
        const newTaskInstance = new TaskModel(requestData.body);
        const createdTask = await newTaskInstance.save();
        responseData.status(201).json(createdTask);
    } catch (createError) {
        responseData.status(400).json({ message: createError.message });
    }
});

serverApp.put('/api/tasks/:id', async (requestData, responseData) => {
    try {
        console.log('PUT request received for task:', requestData.params.id);
        console.log('Update data:', requestData.body);
        
        if (mongoDatabase.connection.readyState !== 1) {
            return responseData.status(503).json({ message: 'Database not connected' });
        }
        
        const updatedTaskInstance = await TaskModel.findByIdAndUpdate(
            requestData.params.id,
            requestData.body,
            { new: true, runValidators: true }
        );
        
        if (!updatedTaskInstance) {
            console.log('Task not found with ID:', requestData.params.id);
            return responseData.status(404).json({ message: 'Task not found' });
        }
        
        console.log('Task updated successfully:', updatedTaskInstance.title);
        responseData.json(updatedTaskInstance);
    } catch (updateError) {
        console.error('Error updating task:', updateError.message);
        responseData.status(400).json({ message: updateError.message });
    }
});

serverApp.delete('/api/tasks/:id', async (requestData, responseData) => {
    try {
        const deletedTaskInstance = await TaskModel.findByIdAndDelete(requestData.params.id);
        if (!deletedTaskInstance) {
            return responseData.status(404).json({ message: 'Task not found' });
        }
        responseData.json({ message: 'Task deleted successfully' });
    } catch (deleteError) {
        responseData.status(500).json({ message: deleteError.message });
    }
});

serverApp.get('/', (requestData, responseData) => {
    responseData.sendFile(pathModule.join(__dirname, 'public', 'index.html'));
});

serverApp.get('/api/health', (requestData, responseData) => {
    responseData.json({ message: 'Task Manager API is running!' });
});

serverApp.listen(serverPort, () => {
    console.log(`Server is running on port ${serverPort}`);
});
